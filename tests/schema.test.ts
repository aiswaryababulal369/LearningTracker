// Runs the real migration in an in-process Postgres and checks it as two different users.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseSyllabi } from '../src/lib/parser';

const ALICE = '00000000-0000-0000-0000-00000000000a';
const BOB = '00000000-0000-0000-0000-00000000000b';
const TABLES = ['syllabus', 'section', 'item', 'daily_pick', 'note', 'activity_log', 'todo'];
const db = new PGlite();

async function as<T = Record<string, any>>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.uid', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

beforeAll(async () => {
  // The parts of Supabase the migration relies on.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${ALICE}'), ('${BOB}');
  `);
  await db.exec(readFileSync('supabase/migrations/20261214000000_init.sql', 'utf8'));
  const todoSql = readFileSync('supabase/migrations/20261214200000_todo.sql', 'utf8');
  await db.exec(todoSql);
  await db.exec(todoSql); // pasted twice by mistake
  const [java] = parseSyllabi(readFileSync('src/seed/core-java.md', 'utf8')).syllabi;
  for (const user of [ALICE, BOB]) await as(user, 'select public.import_syllabus($1)', [java]);
});

describe('import', () => {
  it('saves every section and item in order', async () => {
    const rows = await as(ALICE, 'select position, text, kind from public.item order by position');
    expect(rows.map((r) => r.position)).toEqual(rows.map((_, i) => i));
    expect(rows[0].text).toBe('JDK, JRE and JVM');
    expect(rows.at(-1)).toMatchObject({ kind: 'criteria', text: 'I have pushed my practice code to Git.' });
    expect(await as(ALICE, 'select * from public.section')).toHaveLength(10);
  });

  it('saves nothing when one item is invalid', async () => {
    const bad = { title: 'Bad', sections: [{ title: 'S', items: [{ kind: 'topic', text: 'x', status: 'nope' }] }] };
    await expect(as(ALICE, 'select public.import_syllabus($1)', [bad])).rejects.toThrow();
    expect(await as(ALICE, 'select * from public.syllabus')).toHaveLength(1);
  });
});

describe('status trigger', () => {
  const [FIRST, SECOND] = [0, 1].map((p) => `(select id from public.item where position = ${p})`);
  const setStatus = (status: string, when: string | null = null) =>
    as(ALICE, `update public.item set status = $1, status_changed_at = coalesce($2, status_changed_at) where id = ${FIRST} returning *`, [status, when]);

  it('logs each change once and keeps completed_at in step', async () => {
    const [done] = await setStatus('completed', '2026-12-01T10:00:00Z');
    expect(done.completed_at.toISOString()).toBe('2026-12-01T10:00:00.000Z');
    await setStatus('completed', '2026-12-02T10:00:00Z'); // a retry
    const [back] = await setStatus('revision');
    expect(back.completed_at).toBeNull();
    const logs = await as(ALICE, 'select from_status, to_status, at from public.activity_log order by at');
    expect(logs.map((l) => `${l.from_status}>${l.to_status}`)).toEqual(['not_started>completed', 'completed>revision']);
  });

  it('does not accept a time in the future', async () => {
    const [row] = await as(ALICE, `update public.item set status = 'learning', status_changed_at = '2999-01-01' where id = ${SECOND} returning *`);
    expect(row.status_changed_at.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
  });
});

describe('notes and picks', () => {
  it('keeps one note per topic and one per syllabus', async () => {
    const save = (itemId: string, body: string) => as(ALICE, `
      insert into public.note (syllabus_id, item_id, body_md) values ((select id from public.syllabus), ${itemId}, $1)
      on conflict (user_id, syllabus_id, item_id) do update set body_md = excluded.body_md`, [body]);
    const topic = '(select id from public.item where position = 0)';
    for (const body of ['one', 'two']) { await save('null', body); await save(topic, body); }
    const notes = await as(ALICE, 'select body_md from public.note');
    expect(notes).toEqual([{ body_md: 'two' }, { body_md: 'two' }]);
  });

  it('allows one pick per syllabus per day', async () => {
    const insert = `insert into public.daily_pick (date, syllabus_id, item_id)
      select '2026-12-14', syllabus_id, id from public.item where position = `;
    await as(ALICE, insert + 0);
    await expect(as(ALICE, insert + 1)).rejects.toThrow(/unique/);
  });
});

describe('to-dos', () => {
  it('saves, ticks and deletes, and refuses an empty one', async () => {
    const save = (text: string, done: string | null) => as(ALICE, `
      insert into public.todo (id, date, text, done_at) values ('${ALICE}', '2026-12-14', $1, $2)
      on conflict (id) do update set text = excluded.text, done_at = excluded.done_at`, [text, done]);
    await save('Buy milk', null);
    await save('Buy milk', '2026-12-14T10:00:00Z');
    const rows = await as(ALICE, 'select text, done_at from public.todo');
    expect(rows).toHaveLength(1);
    expect(rows[0].done_at).not.toBeNull();
    await expect(save('  ', null)).rejects.toThrow(/check/);
    expect(await as(BOB, 'delete from public.todo returning id')).toEqual([]);
    expect(await as(ALICE, 'delete from public.todo returning id')).toHaveLength(1);
  });
});

describe('row-level security', () => {
  it('is on for every table', async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity`);
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES].sort());
  });

  it('gives signed-out visitors nothing', async () => {
    for (const t of TABLES) await expect(as(null, `select * from public.${t}`)).rejects.toThrow(/permission denied/);
    await expect(as(null, `select public.import_syllabus('{}')`)).rejects.toThrow(/permission denied/);
  });

  it('hides and protects rows from other users', async () => {
    for (const t of TABLES) {
      expect(await as(BOB, `select * from public.${t} where user_id = $1`, [ALICE])).toEqual([]);
    }
    expect(await as(BOB, `update public.item set status = 'completed' where user_id = $1 returning id`, [ALICE])).toEqual([]);
    expect(await as(BOB, 'delete from public.syllabus where user_id = $1 returning id', [ALICE])).toEqual([]);
    await expect(as(BOB, `insert into public.syllabus (user_id, title) values ($1, 'x')`, [ALICE])).rejects.toThrow(/row-level security/);
  });

  it("refuses a row that points at another user's syllabus", async () => {
    const [{ id }] = await as(ALICE, 'select id from public.syllabus');
    await expect(as(BOB, `insert into public.note (syllabus_id, body_md) values ($1, 'x')`, [id])).rejects.toThrow(/foreign key/);
  });
});

describe('deleting a syllabus', () => {
  it('removes its items, notes and picks but keeps the study history', async () => {
    await as(ALICE, 'delete from public.syllabus');
    for (const t of ['section', 'item', 'daily_pick', 'note']) expect(await as(ALICE, `select * from public.${t}`)).toEqual([]);
    const logs = await as(ALICE, 'select item_id from public.activity_log');
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.every((l) => l.item_id === null)).toBe(true);
    expect((await as(BOB, 'select * from public.item')).length).toBeGreaterThan(0);
  });
});

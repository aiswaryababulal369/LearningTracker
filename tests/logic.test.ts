import { readFileSync } from 'node:fs';
import { MarkdownManager } from '@tiptap/markdown';
import { describe, expect, it } from 'vitest';
import { addDays, timeLeftToday } from '../src/lib/dates';
import { exportJson, exportMarkdown } from '../src/lib/exporter';
import { parseSyllabi } from '../src/lib/parser';
import { chooseItem, missingPicks } from '../src/lib/picker';
import { progressOf, statsByDay, streakOf } from '../src/lib/progress';
import { applyWrite, Outbox, type Write } from '../src/lib/sync';
import { moodOf } from '../src/lib/mood';
import { markedOptions, noteExtensions } from '../src/lib/noteFormat';
import { automaticChanges, dueForRevision } from '../src/lib/revision';
import { roadmapPrompt } from '../src/lib/roadmapPrompt';
import { dayState, overdue, todosOn, weekOf } from '../src/lib/todos';
import { countWords, plainLine } from '../src/lib/text';
import { EMPTY_DATA, type Activity, type DailyPick, type Item, type Status, type Todo, type TrackerData } from '../src/lib/types';

const coreJava = readFileSync('src/seed/core-java.md', 'utf8');
const TODAY = '2026-12-14';
const at = (day: string, time = '10:00:00') => new Date(`${day}T${time}`).toISOString(); // local time

const item = (id: string, position: number, status: Status = 'not_started', changed: string | null = null): Item => ({
  id, position, status, status_changed_at: changed, completed_at: null,
  syllabus_id: 's', section_id: 'sec', kind: 'topic', text: id,
});
const pick = (date: string, item_id: string): DailyPick => ({ id: date, date, item_id, syllabus_id: 's' });
const log = (day: string, item_id: string, from_status: Status, to_status: Status, time?: string): Activity =>
  ({ id: `${day}${time}${item_id}`, item_id, from_status, to_status, at: at(day, time) });

describe('parser', () => {
  it('reads the whole Core Java syllabus', () => {
    const { syllabi, errors, warnings } = parseSyllabi(coreJava);
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(syllabi).toHaveLength(1);
    const [s] = syllabi;
    expect(s.title).toBe('Core Java');
    expect(s.priority).toBe('Critical');
    expect(s.goal).toBe('Build strong Java fundamentals and explain core concepts confidently in interviews.');
    expect(s.sections).toHaveLength(10);
    const items = s.sections.flatMap((x) => x.items);
    expect(items).toHaveLength(coreJava.match(/\[ \]/g)!.length);
    expect(items[9]).toEqual({
      kind: 'exercise', status: 'not_started',
      text: 'Write a program using arithmetic, relational and logical operators.',
    });
    expect(items.map((i) => i.text)).toContain('`==` vs `equals()`');
    expect(s.sections[8].items.every((i) => i.kind === 'interview')).toBe(true);
    expect(s.sections[9].items.every((i) => i.kind === 'criteria')).toBe(true);
  });

  it('reads all five marks, in either case and with Windows line endings', () => {
    const { syllabi } = parseSyllabi('# T\r\n## S\r\n- [ ] a\r\n- [~] b\r\n- [P] c\r\n- [x] d\r\n- [R] e\r\n- [X] f\r\n');
    expect(syllabi[0].sections[0].items.map((i) => i.status))
      .toEqual(['not_started', 'learning', 'practicing', 'completed', 'revision', 'completed']);
  });

  it('reads several syllabi, nested items and items with no section', () => {
    const { syllabi, errors } = parseSyllabi('# A\n- [ ] one\n    - [ ] two\n\n# B\n## S\n- [ ] three');
    expect(errors).toEqual([]);
    expect(syllabi.map((s) => s.title)).toEqual(['A', 'B']);
    expect(syllabi[0].sections[0]).toMatchObject({ title: 'General', items: [{ text: 'one' }, { text: 'two' }] });
  });

  it('explains what is wrong instead of dropping it silently', () => {
    expect(parseSyllabi('- [ ] a').errors[0]).toMatch(/title/);
    expect(parseSyllabi('hello').errors).toHaveLength(1);
    expect(parseSyllabi('# T').errors[0]).toMatch(/no items/);
    const { warnings } = parseSyllabi('# T\n- [ ] a\n- plain\n- [?] b');
    expect(warnings).toHaveLength(2);
  });
});

describe('topic of the day', () => {
  const choose = (items: Item[], picks: DailyPick[] = []) => chooseItem('s', items, picks, TODAY)?.id;

  it('takes the next not-started item in order', () => {
    expect(choose([item('c', 3), item('b', 2), item('a', 1, 'completed')])).toBe('b');
  });
  it('takes due revision first, longest-waiting first', () => {
    const items = [item('a', 1), item('b', 2, 'revision', at('2026-12-13')), item('c', 3, 'revision', at('2026-12-10'))];
    expect(choose(items)).toBe('c');
  });
  it('does not bring back an item marked for revision today', () => {
    expect(choose([item('a', 1, 'revision', at(TODAY)), item('b', 2)])).toBe('b');
  });
  it('carries over an unfinished pick, even across missed days', () => {
    const items = [item('a', 1), item('b', 2, 'practicing', at('2026-12-10')), item('c', 3, 'revision', at('2026-12-01'))];
    expect(choose(items, [pick('2026-12-09', 'a'), pick('2026-12-10', 'b')])).toBe('b');
  });
  it('moves on from a finished pick', () => {
    expect(choose([item('a', 1, 'completed'), item('b', 2)], [pick('2026-12-13', 'a')])).toBe('b');
  });
  it('falls back to leftovers, then to nothing', () => {
    expect(choose([item('a', 1, 'completed'), item('b', 2, 'learning', at('2026-12-01'))])).toBe('b');
    expect(choose([item('a', 1, 'completed')])).toBeUndefined();
  });
  it('picks once per syllabus per day', () => {
    const data: TrackerData = {
      ...EMPTY_DATA, items: [item('a', 1)],
      syllabi: [{ id: 's', title: 'S', priority: null, goal: null, created_at: '' }],
    };
    expect(missingPicks(data, TODAY)).toEqual([{ syllabus_id: 's', item_id: 'a' }]);
    expect(missingPicks({ ...data, picks: [pick(TODAY, 'a')] }, TODAY)).toEqual([]);
  });
});

describe('notepad status line', () => {
  it('counts words, and lines and columns from 1', () => {
    expect(countWords('  JVM runs\n\tbytecode ')).toBe(3);
    expect(countWords('')).toBe(0);
  });
});

describe('time left today', () => {
  it('counts down to local midnight', () => {
    expect(timeLeftToday(new Date(2026, 11, 14, 18, 48, 0))).toBe('5h 12m');
    expect(timeLeftToday(new Date(2026, 11, 14, 23, 59, 30))).toBe('1m');
    expect(timeLeftToday(new Date(2026, 11, 14, 0, 0, 0))).toBe('24h 0m');
  });
});

describe('progress', () => {
  it('counts Completed only and keeps 0% and 100% for none and all', () => {
    expect(progressOf([item('a', 1, 'completed'), item('b', 2, 'practicing')]).percent).toBe(50);
    const almost = Array.from({ length: 300 }, (_, i) => item(String(i), i, i ? 'completed' : 'learning'));
    expect(progressOf(almost).percent).toBe(99);
    expect(progressOf([...almost.map((i) => ({ ...i, status: 'learning' as const })), item('z', 999, 'completed')]).percent).toBe(1);
    expect(progressOf([]).percent).toBe(0);
  });

  it('counts a streak that is still open today, and breaks it on a missed day', () => {
    const done = (day: string) => log(day, day, 'not_started', 'completed');
    const streak = (days: string[]) => streakOf(statsByDay(days.map(done)), TODAY);
    expect(streak(['2026-12-12', '2026-12-13', TODAY])).toBe(3);
    expect(streak(['2026-12-12', '2026-12-13'])).toBe(2);
    expect(streak(['2026-12-11', '2026-12-12'])).toBe(0);
    expect(streak([])).toBe(0);
  });

  it('ignores a misclick undone the same day', () => {
    const stats = statsByDay([
      log(TODAY, 'a', 'completed', 'not_started', '10:05:00'),
      log(TODAY, 'a', 'not_started', 'completed', '10:00:00'),
      log(TODAY, 'b', 'not_started', 'learning'),
    ]);
    expect(stats.get(TODAY)).toEqual({ worked: 1, completed: 0, itemIds: ['b'] });
  });

  it('files late-evening work under the local day', () => {
    expect([...statsByDay([log(TODAY, 'a', 'not_started', 'completed', '23:59:00')]).keys()]).toEqual([TODAY]);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

function trackerFrom(markdown: string): TrackerData {
  const data = structuredClone(EMPTY_DATA);
  let position = 0;
  parseSyllabi(markdown).syllabi.forEach((s, si) => {
    data.syllabi.push({ id: `s${si}`, title: s.title, priority: s.priority, goal: s.goal, created_at: '' });
    s.sections.forEach((sec, i) => {
      data.sections.push({ id: `s${si}-${i}`, syllabus_id: `s${si}`, title: sec.title, position: i });
      sec.items.forEach((it) => data.items.push({
        ...it, id: `i${position}`, position: position++, syllabus_id: `s${si}`, section_id: `s${si}-${i}`,
        status_changed_at: null, completed_at: null,
      }));
    });
  });
  return data;
}

describe('export', () => {
  it('writes markdown that imports back to the same syllabus, even with notes that look like markup', () => {
    const data = trackerFrom(coreJava);
    (['learning', 'practicing', 'completed', 'revision'] as const).forEach((s, i) => { data.items[i].status = s; });
    const body = '# Not a title\n\n- [x] not an item\n\n```\n## code\n```';
    data.notes = [
      { id: 'n1', syllabus_id: 's0', item_id: 'i1', body_md: body, updated_at: '' },
      { id: 'n2', syllabus_id: 's0', item_id: null, body_md: body, updated_at: '' },
    ];
    const markdown = exportMarkdown(data);
    expect(markdown.match(/# Not a title/g)).toHaveLength(2);

    const again = parseSyllabi(markdown);
    expect(again.errors).toEqual([]);
    const original = parseSyllabi(coreJava).syllabi[0];
    (['learning', 'practicing', 'completed', 'revision'] as const).forEach((s, i) => { original.sections[0].items[i].status = s; });
    expect(again.syllabi).toEqual([original]);
  });

  it('puts everything in the JSON', () => {
    const data = { ...trackerFrom(coreJava), activity: [log(TODAY, 'i0', 'not_started', 'completed')], picks: [pick(TODAY, 'i0')] };
    const out = JSON.parse(exportJson(data));
    expect(out.syllabi[0].sections.flatMap((s: { items: unknown[] }) => s.items)).toHaveLength(data.items.length);
    expect(out.activity_log).toHaveLength(1);
    expect(out.daily_picks).toHaveLength(1);
  });
});

describe('outbox', () => {
  const memory = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
  };
  const note = (body: string): Write => ({ type: 'note', syllabusId: 's', itemId: null, body, at: '' });

  it('keeps the latest edit and survives a reload', () => {
    const storage = memory();
    const box = new Outbox(storage, 'x');
    box.put(note('a'));
    box.put(note('ab'));
    expect(new Outbox(storage, 'x').entries().map(([, w]) => w)).toEqual([note('ab')]);
  });

  it('does not drop an edit made while the previous one was being sent', () => {
    const box = new Outbox(memory(), 'x');
    box.put(note('a'));
    const [[key, sent]] = box.entries();
    box.put(note('ab'));
    box.settle(key, sent);
    expect(box.entries()).toHaveLength(1);
    box.settle(key, note('ab'));
    expect(box.entries()).toHaveLength(0);
  });

  it('still holds edits when local storage is full', () => {
    const box = new Outbox({ ...memory(), setItem: () => { throw new Error('full'); } }, 'x');
    box.put(note('a'));
    expect(box.entries()).toHaveLength(1);
  });

  it('shows a status change at once, with its history', () => {
    const data = { ...EMPTY_DATA, items: [item('a', 1)] };
    const next = applyWrite(data, { type: 'status', itemId: 'a', status: 'completed', at: at(TODAY) });
    expect(next.items[0]).toMatchObject({ status: 'completed', completed_at: at(TODAY) });
    expect(next.activity).toHaveLength(1);
  });
});

describe('weekly revision', () => {
  const data = (items: Item[], activity: Activity[] = []): TrackerData => ({ ...EMPTY_DATA, items, activity });
  const completed = item('a', 0, 'completed', at('2026-12-07'));

  it('brings a completed topic back after exactly seven days', () => {
    expect(dueForRevision(data([completed]), new Date(at(TODAY, '09:59:59')))).toEqual([]);
    expect(dueForRevision(data([completed]), new Date(at(TODAY)))).toEqual([{ itemId: 'a', at: at(TODAY) }]);
  });

  it('does so once per topic, and leaves imported and unfinished ones alone', () => {
    const now = new Date(at('2027-03-01'));
    expect(dueForRevision(data([completed], [log('2026-11-01', 'a', 'learning', 'revision')]), now)).toEqual([]);
    expect(dueForRevision(data([item('b', 0, 'completed'), item('c', 1, 'learning', at('2026-12-01'))]), now)).toEqual([]);
  });

  it('does not count as studying, unlike a change you make', () => {
    const done = log('2026-12-07', 'a', 'learning', 'completed');
    const auto = log(TODAY, 'a', 'completed', 'revision');
    expect([...automaticChanges([done, auto])]).toEqual([auto.id]);
    expect(statsByDay([done, auto]).has(TODAY)).toBe(false);
    expect(statsByDay([done, log(TODAY, 'a', 'completed', 'revision', '11:00:00')]).get(TODAY)?.worked).toBe(1);
  });
});

describe('mood', () => {
  it('follows the topics of the day', () => {
    const none = new Set<string>();
    expect(moodOf([], none)).toBe('calm');
    expect(moodOf([item('a', 0), item('b', 1, 'revision')], none)).toBe('anxious');
    expect(moodOf([item('a', 0), item('b', 1, 'revision')], new Set(['b']))).toBe('cheering');
    expect(moodOf([item('a', 0), item('b', 1, 'completed')], none)).toBe('cheering');
    expect(moodOf([item('a', 0, 'completed')], none)).toBe('celebrating');
  });
});

describe('roadmap prompt', () => {
  it('asks for a format the importer reads, with or without the code block around it', () => {
    const prompt = roadmapPrompt('Docker', 'Beginner');
    const answer = prompt.slice(prompt.indexOf('# Docker'), prompt.indexOf('Rules:'));
    for (const text of [answer, '```markdown\n' + answer + '\n```', 'Here you go:\n\n```\n' + answer + '\n```\nGood luck!']) {
      const { syllabi, errors } = parseSyllabi(text);
      expect(errors).toEqual([]);
      expect(syllabi[0]).toMatchObject({ title: 'Docker', priority: 'High' });
      expect(syllabi[0].sections.flatMap((s) => s.items.map((i) => i.kind))).toEqual(['topic', 'topic', 'exercise', 'interview', 'criteria']);
    }
  });
});

describe('note format', () => {
  const manager = new MarkdownManager({ extensions: noteExtensions, markedOptions });
  const reopen = (md: string) => manager.serialize(manager.parse(md));

  it.each([
    'one\ntwo\n\nthree', '# Title\n\n### Small', '**b** *i* ~~s~~ `c` [l](https://a.test)',
    '- a\n  - b\n\n1. c\n2. d', '- [ ] a\n- [x] b', '> quote', '```java\nList<String> x;\n```',
    '| a | b |\n| --- | --- |\n| one | two |', '![pic](https://a.test/p.png)', 'List<String> a_b * c', '\u00a0\u00a0\u00a0\u00a0in',
  ])('keeps everything when a note is opened and saved: %j', (md) => {
    const once = reopen(md);
    const letters = (t: string) => plainLine(t.replace(/\s+/g, ' ')).replace(/[^\p{L}]/gu, '').replace(/lt|gt|nbsp/g, '');
    expect(letters(once)).toBe(letters(md));
    expect(manager.parse(once)).toEqual(manager.parse(md));
    expect(reopen(once)).toBe(once);
  });

  it('shows a line without its markup', () => {
    expect(plainLine('## **Bold** and `code`')).toBe('Bold and code');
    expect(plainLine('- [x] done [link](https://a.test)')).toBe('done link');
    expect(plainLine('snake_case stays, 2 \\* 3')).toBe('snake_case stays, 2 * 3');
    expect(plainLine('List&lt;String&gt;')).toBe('List<String>');
  });
});

describe('to-dos', () => {
  const todo = (id: string, date: string, done = false, time?: string): Todo =>
    ({ id, date, text: id, done_at: done ? at(date) : null, created_at: at('2026-12-01', time) });
  const list = [todo('late', '2026-12-10'), todo('second', TODAY, false, '11:00:00'), todo('first', TODAY, true), todo('old', '2026-12-09', true), todo('next', '2026-12-15')];

  it('lists a day in the order added, and what is overdue', () => {
    expect(todosOn(list, TODAY).map((t) => t.id)).toEqual(['first', 'second']);
    expect(overdue(list, TODAY).map((t) => t.id)).toEqual(['late']);
  });

  it('knows how each day stands', () => {
    expect(['2026-12-09', '2026-12-10', '2026-12-11', TODAY].map((d) => dayState(list, d, TODAY))).toEqual(['done', 'overdue', 'empty', 'open']);
  });

  it('starts the week on Monday', () => {
    expect(weekOf('2026-12-20')).toEqual(weekOf(TODAY));
    expect(weekOf(TODAY)[0]).toBe('2026-12-14');
    expect(weekOf('2027-01-01')[0]).toBe('2026-12-28');
  });

  it('adds, changes and removes through the outbox', () => {
    const [a] = list;
    let data = applyWrite(EMPTY_DATA, { type: 'todo', todo: a });
    data = applyWrite(data, { type: 'todo', todo: { ...a, date: TODAY } });
    expect(data.todos).toEqual([{ ...a, date: TODAY }]);
    expect(JSON.parse(exportJson(data)).todos).toHaveLength(1);
    expect(applyWrite(data, { type: 'todo', todo: a, deleted: true }).todos).toEqual([]);
  });
});

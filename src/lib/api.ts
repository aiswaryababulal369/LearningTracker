import type { ParsedSyllabus } from './parser';
import { supabase } from './supabase';
import type { Write } from './sync';
import type { Activity, DailyPick, Item, Note, Section, Syllabus, Todo, TrackerData } from './types';

const PAGE = 1000; // Supabase returns at most 1000 rows per request

async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await supabase.from(table).select(columns).order('id').range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as T[]));
    if (data.length < PAGE) return rows;
  }
}

/** null when the table is not there yet, so that the rest of the app works without it. */
async function fetchTodos(): Promise<Todo[] | null> {
  try {
    return await fetchAll<Todo>('todo', 'id,date,text,done_at,created_at');
  } catch (e) {
    if (['PGRST205', '42P01'].includes((e as { code?: string }).code ?? '')) return null;
    throw e;
  }
}

export async function fetchTracker(): Promise<TrackerData> {
  const [syllabi, sections, items, picks, notes, activity, todos] = await Promise.all([
    fetchAll<Syllabus>('syllabus', 'id,title,priority,goal,created_at'),
    fetchAll<Section>('section', 'id,syllabus_id,title,position'),
    fetchAll<Item>('item', 'id,syllabus_id,section_id,kind,text,position,status,status_changed_at,completed_at'),
    fetchAll<DailyPick>('daily_pick', 'id,date,syllabus_id,item_id'),
    fetchAll<Note>('note', 'id,syllabus_id,item_id,body_md,updated_at'),
    fetchAll<Activity>('activity_log', 'id,item_id,from_status,to_status,at'),
    fetchTodos(),
  ]);
  syllabi.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { syllabi, sections, items, picks, notes, activity, todos: todos ?? [], todosMissing: todos === null };
}

export async function sendWrite(w: Write): Promise<void> {
  const { error } =
    w.type === 'status'
      ? await supabase.from('item').update({ status: w.status, status_changed_at: w.at }).eq('id', w.itemId)
      : w.type === 'note'
        ? await supabase.from('note').upsert(
            { syllabus_id: w.syllabusId, item_id: w.itemId, body_md: w.body, updated_at: w.at },
            { onConflict: 'user_id,syllabus_id,item_id' },
          )
      : w.type === 'todo'
        ? w.deleted
          ? await supabase.from('todo').delete().eq('id', w.todo.id)
          : await supabase.from('todo').upsert(w.todo)
        // Another device may have picked first; its pick stays.
        : await supabase.from('daily_pick').upsert(w.pick, {
            onConflict: 'user_id,date,syllabus_id', ignoreDuplicates: true,
          });
  // 23503: the syllabus or topic was deleted meanwhile, so there is nothing left to save to.
  if (error && error.code !== '23503') throw error;
}

export async function importSyllabus(s: ParsedSyllabus): Promise<string> {
  const { data, error } = await supabase.rpc('import_syllabus', { payload: s });
  if (error) throw error;
  return data as string;
}

export async function deleteSyllabus(id: string): Promise<void> {
  const { error } = await supabase.from('syllabus').delete().eq('id', id);
  if (error) throw error;
}

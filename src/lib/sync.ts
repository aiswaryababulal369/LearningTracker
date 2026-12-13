import type { Activity, DailyPick, Note, Status, Todo, TrackerData } from './types';

/**
 * Every status change, note edit, to-do and daily pick is written to this outbox first (in local
 * storage) and then sent to Supabase. A dropped connection or a closed tab loses nothing:
 * whatever is left is sent the next time the app is online.
 */
export type Write =
  | { type: 'status'; itemId: string; status: Status; at: string }
  | { type: 'note'; syllabusId: string; itemId: string | null; body: string; at: string }
  | { type: 'todo'; todo: Todo; deleted?: boolean }
  | { type: 'pick'; pick: DailyPick };

/** One entry per thing being changed, so fast edits collapse into the latest one. */
export function keyOf(w: Write): string {
  if (w.type === 'status') return `status:${w.itemId}`;
  if (w.type === 'note') return `note:${w.syllabusId}:${w.itemId ?? ''}`;
  if (w.type === 'todo') return `todo:${w.todo.id}`;
  return `pick:${w.pick.date}:${w.pick.syllabus_id}`;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class Outbox {
  /** Used only when local storage is full or blocked. */
  private memory: string | null = null;
  constructor(private storage: KeyValueStore, private name: string) {}

  // Always read back from storage: another tab may share this outbox.
  entries(): [string, Write][] {
    try {
      return Object.entries(JSON.parse(this.memory ?? this.storage.getItem(this.name) ?? '{}'));
    } catch {
      return [];
    }
  }

  private save(entries: [string, Write][]) {
    const value = JSON.stringify(Object.fromEntries(entries));
    try {
      this.storage.setItem(this.name, value);
      this.memory = null;
    } catch {
      this.memory = value;
    }
  }

  put(w: Write) {
    const key = keyOf(w);
    this.save([...this.entries().filter(([k]) => k !== key), [key, w]]);
  }

  /** Removes an entry once it is sent, unless it was changed again while it was on its way. */
  settle(key: string, sent: Write) {
    this.save(this.entries().filter(([k, w]) => k !== key || JSON.stringify(w) !== JSON.stringify(sent)));
  }

  clear() {
    this.memory = null;
    this.storage.removeItem(this.name);
  }
}

/** Shows a change straight away, and re-applies unsent changes on top of freshly loaded data. */
export function applyWrite(data: TrackerData, w: Write): TrackerData {
  if (w.type === 'status') {
    const item = data.items.find((i) => i.id === w.itemId);
    if (!item || item.status === w.status) return data;
    const event: Activity = {
      id: crypto.randomUUID(), item_id: item.id, from_status: item.status, to_status: w.status, at: w.at,
    };
    return {
      ...data,
      items: data.items.map((i) => i.id === w.itemId
        ? { ...i, status: w.status, status_changed_at: w.at, completed_at: w.status === 'completed' ? w.at : null }
        : i),
      activity: [...data.activity, event],
    };
  }
  if (w.type === 'note') {
    const isSame = (n: Note) => n.syllabus_id === w.syllabusId && n.item_id === w.itemId;
    const old = data.notes.find(isSame);
    const note: Note = {
      id: old?.id ?? crypto.randomUUID(), syllabus_id: w.syllabusId, item_id: w.itemId, body_md: w.body, updated_at: w.at,
    };
    return { ...data, notes: old ? data.notes.map((n) => (isSame(n) ? note : n)) : [...data.notes, note] };
  }
  if (w.type === 'todo') {
    const others = data.todos.filter((t) => t.id !== w.todo.id);
    return { ...data, todos: w.deleted ? others : [...others, w.todo] };
  }
  const taken = data.picks.some((p) => p.date === w.pick.date && p.syllabus_id === w.pick.syllabus_id);
  return taken ? data : { ...data, picks: [...data.picks, w.pick] };
}

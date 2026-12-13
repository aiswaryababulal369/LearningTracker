import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as api from '../lib/api';
import { toDay, type Day } from '../lib/dates';
import type { ParsedSyllabus } from '../lib/parser';
import { missingPicks } from '../lib/picker';
import { dueForRevision } from '../lib/revision';
import { applyWrite, Outbox, type Write } from '../lib/sync';
import { EMPTY_DATA, type Status, type Todo, type TrackerData } from '../lib/types';

export type SyncState = 'saved' | 'saving' | 'offline' | 'error';

interface Tracker {
  data: TrackerData;
  today: Day;
  sync: SyncState;
  syncError: string | null;
  setStatus(itemId: string, status: Status): void;
  setNote(syllabusId: string, itemId: string | null, body: string): void;
  addTodo(date: Day, text: string): void;
  toggleTodo(todo: Todo): void;
  moveTodos(todos: Todo[], date: Day): void;
  deleteTodo(todo: Todo): void;
  importSyllabi(list: ParsedSyllabus[]): Promise<string[]>;
  deleteSyllabus(id: string): Promise<void>;
  /** Sends anything unsent. Resolves to false when something could not be sent. */
  flush(): Promise<boolean>;
  /** Loads everything again from the server. */
  refresh(): Promise<void>;
  forgetDevice(): void;
}

const Context = createContext<Tracker | null>(null);

export function useTracker(): Tracker {
  const tracker = use(Context);
  if (!tracker) throw new Error('useTracker must be used inside TrackerProvider');
  return tracker;
}

const NOTE_DELAY = 800;
const RETRY_DELAY = 15_000;
const REFRESH_AFTER = 60_000;

const errorText = (e: unknown) =>
  e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e);

function useToday(): Day {
  const [today, setToday] = useState(() => toDay(new Date()));
  useEffect(() => {
    const check = () => setToday(toDay(new Date()));
    const timer = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

function readCache(key: string): TrackerData | null {
  try {
    const value = localStorage.getItem(key);
    return value ? { ...EMPTY_DATA, ...JSON.parse(value) } : null;
  } catch {
    return null;
  }
}

export function TrackerProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const cacheKey = `study-tracker:data:${userId}`;
  const outbox = useMemo(() => new Outbox(localStorage, `study-tracker:outbox:${userId}`), [userId]);
  const today = useToday();

  const [data, setData] = useState<TrackerData | null>(() => {
    const cached = readCache(cacheKey);
    return cached && outbox.entries().reduce((d, [, w]) => applyWrite(d, w), cached);
  });
  const [sync, setSync] = useState<SyncState>('saved');
  const [syncError, setSyncError] = useState<string | null>(null);
  /** Picks are only made once we know what the server has (or know that we can't reach it). */
  const [checkedServer, setCheckedServer] = useState(false);

  const edits = useRef(0); // counts local changes, to spot a refresh that they overtook
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flushing = useRef<Promise<boolean> | null>(null);
  const loadedAt = useRef(0);
  const forgotten = useRef(false);

  const fail = useCallback((e: unknown) => {
    setSync(navigator.onLine ? 'error' : 'offline');
    setSyncError(errorText(e));
  }, []);

  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    if (flushing.current) return flushing.current;
    const run = (async () => {
      await null; // so that flushing.current is set before this can finish
      try {
        for (let entries = outbox.entries(); entries.length > 0; entries = outbox.entries()) {
          setSync('saving');
          let failure: unknown;
          for (const [key, write] of entries) {
            try {
              await api.sendWrite(write);
              outbox.settle(key, write);
            } catch (e) {
              failure ??= e; // keep it for the retry, and don't let it hold up the others
            }
          }
          if (failure) throw failure;
        }
        setSync('saved');
        setSyncError(null);
        return true;
      } catch (e) {
        fail(e);
        timer.current = setTimeout(() => void flush(), RETRY_DELAY);
        return false;
      } finally {
        flushing.current = null;
      }
    })();
    flushing.current = run;
    return run;
  }, [outbox, fail]);

  const refresh = useCallback(async () => {
    try {
      for (;;) {
        await flush();
        const before = edits.current;
        const fresh = await api.fetchTracker();
        if (edits.current !== before) continue; // edited while loading: what we loaded is already old
        setData(outbox.entries().reduce((d, [, w]) => applyWrite(d, w), fresh));
        loadedAt.current = Date.now();
        break;
      }
    } catch (e) {
      fail(e);
    } finally {
      setCheckedServer(true);
    }
  }, [flush, outbox, fail]);

  const write = useCallback((w: Write, delay = 0) => {
    edits.current++;
    outbox.put(w);
    setData((d) => applyWrite(d ?? EMPTY_DATA, w));
    setSync((s) => (s === 'saved' ? 'saving' : s));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  }, [outbox, flush]);

  useEffect(() => void refresh(), [refresh]);

  // Catch up when the connection or the tab comes back; send unsaved notes when the tab goes away.
  useEffect(() => {
    const onOnline = () => void refresh();
    const onOffline = () => setSync('offline');
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') void flush();
      else if (Date.now() - loadedAt.current > REFRESH_AFTER) void refresh();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(timer.current);
    };
  }, [refresh, flush]);

  // Week-old completions go back to Needs revision; then make any pick that is missing for today.
  useEffect(() => {
    if (!data || !checkedServer) return;
    // Only on data fresh from the server: an old copy could undo work done on another device.
    const due = loadedAt.current > 0 ? dueForRevision(data, new Date()) : [];
    if (due.length > 0) {
      for (const { itemId, at } of due) write({ type: 'status', itemId, status: 'revision', at });
      return; // the picks are made on the next run, from the updated items
    }
    for (const p of missingPicks(data, today)) {
      write({ type: 'pick', pick: { id: crypto.randomUUID(), date: today, ...p } });
    }
  }, [data, checkedServer, today, write]);

  useEffect(() => {
    if (!data || forgotten.current) return;
    const id = setTimeout(() => {
      if (forgotten.current) return;
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } catch {
        localStorage.removeItem(cacheKey); // too big to cache: the app still works online
      }
    }, 300);
    return () => clearTimeout(id);
  }, [data, cacheKey]);

  const tracker = useMemo<Tracker>(() => ({
    data: data ?? EMPTY_DATA,
    today,
    sync,
    syncError,
    setStatus: (itemId, status) => write({ type: 'status', itemId, status, at: new Date().toISOString() }),
    setNote: (syllabusId, itemId, body) =>
      write({ type: 'note', syllabusId, itemId, body, at: new Date().toISOString() }, NOTE_DELAY),
    addTodo: (date, text) =>
      write({ type: 'todo', todo: { id: crypto.randomUUID(), date, text, done_at: null, created_at: new Date().toISOString() } }),
    toggleTodo: (todo) => write({ type: 'todo', todo: { ...todo, done_at: todo.done_at ? null : new Date().toISOString() } }),
    moveTodos: (todos, date) => {
      for (const todo of todos) write({ type: 'todo', todo: { ...todo, date } });
    },
    deleteTodo: (todo) => write({ type: 'todo', todo, deleted: true }),
    importSyllabi: async (list) => {
      const ids: string[] = [];
      try {
        for (const s of list) ids.push(await api.importSyllabus(s));
      } finally {
        if (ids.length > 0) await refresh();
      }
      return ids;
    },
    deleteSyllabus: async (id) => {
      await api.deleteSyllabus(id);
      await refresh();
    },
    flush,
    refresh,
    forgetDevice: () => {
      forgotten.current = true;
      outbox.clear();
      localStorage.removeItem(cacheKey);
    },
  }), [data, today, sync, syncError, write, refresh, flush, outbox, cacheKey]);

  if (!data) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        {sync === 'error' || sync === 'offline' ? (
          <div className="max-w-md space-y-3">
            <p className="font-semibold">Your data could not be loaded</p>
            <p className="text-sm text-muted">{syncError}</p>
            <button className="btn" onClick={() => void refresh()}>Try again</button>
          </div>
        ) : (
          <p className="text-muted">Loading your syllabi…</p>
        )}
      </main>
    );
  }
  return <Context value={tracker}>{children}</Context>;
}

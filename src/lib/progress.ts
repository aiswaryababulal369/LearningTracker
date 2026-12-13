import { addDays, toDay, type Day } from './dates';
import { automaticChanges } from './revision';
import type { Activity, Item } from './types';

export interface Progress { completed: number; total: number; percent: number }

/** 0% always means none and 100% always means every one. */
export function progressFrom(completed: number, total: number): Progress {
  const rounded = Math.round((completed / (total || 1)) * 100);
  const percent = completed === 0 ? 0 : completed === total ? 100 : Math.min(99, Math.max(1, rounded));
  return { completed, total, percent };
}

/** Only Completed counts. */
export const progressOf = (items: Item[]): Progress =>
  progressFrom(items.filter((i) => i.status === 'completed').length, items.length);

export interface DayStats { worked: number; completed: number; itemIds: string[] }

/**
 * What each day came to, by item: the status an item started the day with against the one it
 * ended with. A misclick that was undone the same day therefore counts for nothing.
 */
export function statsByDay(activity: Activity[]): Map<Day, DayStats> {
  const days = new Map<Day, Map<string, Activity[]>>();
  const automatic = automaticChanges(activity);
  for (const a of [...activity].sort((x, y) => Date.parse(x.at) - Date.parse(y.at))) {
    if (automatic.has(a.id)) continue;
    const day = toDay(a.at);
    const items = days.get(day) ?? new Map<string, Activity[]>();
    const key = a.item_id ?? a.id; // the item was deleted: its history still counts
    items.set(key, [...(items.get(key) ?? []), a]);
    days.set(day, items);
  }

  const result = new Map<Day, DayStats>();
  for (const [day, items] of days) {
    const stats: DayStats = { worked: 0, completed: 0, itemIds: [] };
    for (const [key, events] of items) {
      const from = events[0].from_status;
      const to = events[events.length - 1].to_status;
      if (from === to) continue;
      stats.worked++;
      stats.itemIds.push(key);
      const completedThenRevise =
        to === 'revision' && from !== 'completed' && events.some((e) => e.to_status === 'completed');
      if (to === 'completed' || completedThenRevise) stats.completed++;
    }
    if (stats.worked > 0) result.set(day, stats);
  }
  return result;
}

/** Days in a row with a completion. Today only adds to it: the streak is not lost until the day is over. */
export function streakOf(stats: Map<Day, DayStats>, today: Day): number {
  const done = (day: Day) => (stats.get(day)?.completed ?? 0) > 0;
  let day = done(today) ? today : addDays(today, -1);
  let streak = 0;
  while (done(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

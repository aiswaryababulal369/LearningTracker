import { toDay, type Day } from './dates';
import type { DailyPick, Item, TrackerData } from './types';

/** An unfinished pick is one you never took as far as Completed or Needs revision. */
const isUnfinished = (item: Item) =>
  item.status === 'not_started' || item.status === 'learning' || item.status === 'practicing';

/** Marked for revision today means "come back to it", so it is due from the next day on. */
const isRevisionDue = (item: Item, today: Day) =>
  item.status === 'revision' && (!item.status_changed_at || toDay(item.status_changed_at) < today);

const byOldestChange = (a: Item, b: Item) =>
  (a.status_changed_at ?? '').localeCompare(b.status_changed_at ?? '') || a.position - b.position;

const byPosition = (a: Item, b: Item) => a.position - b.position;

export function lastPickBefore(picks: DailyPick[], syllabusId: string, day: Day): DailyPick | undefined {
  return picks
    .filter((p) => p.syllabus_id === syllabusId && p.date < day)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

/**
 * The topic of the day for one syllabus:
 * 1. yesterday's (or the latest) pick, if it is still unfinished
 * 2. the Needs-revision item that has waited longest
 * 3. the next Not-started item in syllabus order
 * 4. a Learning / Practicing leftover, oldest first
 */
export function chooseItem(syllabusId: string, items: Item[], picks: DailyPick[], today: Day): Item | null {
  const own = items.filter((i) => i.syllabus_id === syllabusId);
  const last = lastPickBefore(picks, syllabusId, today);
  const rolledOver = own.find((i) => i.id === last?.item_id && isUnfinished(i));
  return (
    rolledOver ??
    own.filter((i) => isRevisionDue(i, today)).sort(byOldestChange)[0] ??
    own.filter((i) => i.status === 'not_started').sort(byPosition)[0] ??
    own.filter((i) => i.status === 'learning' || i.status === 'practicing').sort(byOldestChange)[0] ??
    null
  );
}

/** Picks that still need to be made today; syllabi that already have one are left alone. */
export function missingPicks(data: TrackerData, today: Day): { syllabus_id: string; item_id: string }[] {
  const picked = new Set(data.picks.filter((p) => p.date === today).map((p) => p.syllabus_id));
  return data.syllabi.flatMap((s) => {
    if (picked.has(s.id)) return [];
    const item = chooseItem(s.id, data.items, data.picks, today);
    return item ? [{ syllabus_id: s.id, item_id: item.id }] : [];
  });
}

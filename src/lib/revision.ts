import type { Activity, Item, TrackerData } from './types';

const WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Completed topics that are a week old go back to Needs revision, once each. A topic that has
 * already been through revision stays completed: otherwise the same few topics would come round
 * every week and no new topic would ever be picked. Items imported as completed are left alone.
 *
 * The change is dated exactly one week after the completion, so every device works out the same
 * one, and `automaticChanges` can tell it apart from studying.
 */
export function dueForRevision(data: TrackerData, now: Date): { itemId: string; at: string }[] {
  const revised = new Set(data.activity.filter((a) => a.to_status === 'revision').map((a) => a.item_id));
  return data.items.flatMap((item: Item) => {
    if (item.status !== 'completed' || !item.status_changed_at || revised.has(item.id)) return [];
    const due = Date.parse(item.status_changed_at) + WEEK;
    return due <= now.getTime() ? [{ itemId: item.id, at: new Date(due).toISOString() }] : [];
  });
}

/** Ids of the history entries the weekly rule wrote. They are not study, so progress skips them. */
export function automaticChanges(activity: Activity[]): Set<string> {
  const completions = new Set(
    activity.filter((a) => a.to_status === 'completed').map((a) => `${a.item_id}@${Date.parse(a.at) + WEEK}`),
  );
  return new Set(
    activity
      .filter((a) => a.item_id && a.from_status === 'completed' && a.to_status === 'revision')
      .filter((a) => completions.has(`${a.item_id}@${Date.parse(a.at)}`))
      .map((a) => a.id),
  );
}

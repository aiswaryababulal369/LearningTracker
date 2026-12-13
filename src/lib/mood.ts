import type { Item } from './types';

export type Mood = 'calm' | 'anxious' | 'cheering' | 'celebrating';

/**
 * How Partu feels about today's topics: worried until you start, cheering once anything is
 * moving, celebrating when every one is completed. `touched` are the items you changed today.
 */
export function moodOf(picked: Item[], touched: ReadonlySet<string>): Mood {
  if (picked.length === 0) return 'calm';
  if (picked.every((i) => i.status === 'completed')) return 'celebrating';
  const started = (i: Item) =>
    i.status === 'learning' || i.status === 'practicing' || i.status === 'completed' || (i.status === 'revision' && touched.has(i.id));
  return picked.some(started) ? 'cheering' : 'anxious';
}

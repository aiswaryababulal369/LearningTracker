/** Days are 'YYYY-MM-DD' strings in the user's own time zone, so they sort and compare as text. */
export type Day = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(value: Date | string): Day {
  const d = typeof value === 'string' ? new Date(value) : value;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon, so that daylight-saving shifts never move the result to another day. */
export function fromDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(day: Day, n: number): Day {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return fromDay(day).toLocaleDateString(undefined, options);
}

/** Time until local midnight, such as "5h 12m". Counts the minute you are in, so it never says 0m. */
export function timeLeftToday(now: Date): string {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.ceil((midnight.getTime() - now.getTime()) / 60_000);
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h}h ${minutes % 60}m` : `${minutes}m`;
}

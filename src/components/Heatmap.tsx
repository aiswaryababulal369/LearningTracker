import { useEffect, useRef, useState } from 'react';
import { addDays, formatDay, fromDay, type Day } from '../lib/dates';
import type { DayStats } from '../lib/progress';

const WEEKS = 53;
const CELL = 12;
const GAP = 2;
const STEP = CELL + GAP;
const LEFT = 30;
const TOP = 18;

const level = (worked: number) => (worked === 0 ? 0 : worked === 1 ? 1 : worked === 2 ? 2 : worked <= 4 ? 3 : 4);

const describe = (s?: DayStats) =>
  s ? `${s.worked} worked on, ${s.completed} completed` : 'No study logged';

/** One square per day for the last year; weeks run left to right, Monday at the top. */
export function Heatmap({ stats, today }: { stats: Map<Day, DayStats>; today: Day }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ day: Day; x: number; y: number } | null>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth }); // newest weeks first on a phone
  }, []);

  const weekday = (fromDay(today).getDay() + 6) % 7;
  const start = addDays(today, -weekday - (WEEKS - 1) * 7);
  const days = Array.from({ length: (WEEKS - 1) * 7 + weekday + 1 }, (_, i) => addDays(start, i));
  const months = days.flatMap((day, i) =>
    day.endsWith('-01') && i / 7 < WEEKS - 2 ? [{ day, week: Math.ceil(i / 7) }] : []);

  const studied = days.filter((d) => stats.has(d)).reverse();
  const width = LEFT + WEEKS * STEP;

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto overflow-y-hidden pb-2" onPointerLeave={() => setHover(null)}>
        <div className="relative" style={{ width }}>
          <svg
            width={width}
            height={TOP + 7 * STEP}
            className="block"
            role="img"
            aria-label={`Study days in the last year: ${studied.length}. The table below lists them.`}
          >
            {months.map(({ day, week }) => (
              <text key={day} x={LEFT + week * STEP} y={11} className="fill-muted text-[11px]">
                {formatDay(day, { month: 'short' })}
              </text>
            ))}
            {['Mon', 'Wed', 'Fri'].map((name, i) => (
              <text key={name} x={0} y={TOP + i * 2 * STEP + 10} className="fill-muted text-[11px]">{name}</text>
            ))}
            {days.map((day, i) => {
              const x = LEFT + Math.floor(i / 7) * STEP;
              const y = TOP + (i % 7) * STEP;
              return (
                <g key={day} onPointerEnter={() => setHover({ day, x, y })}>
                  <rect x={x - 1} y={y - 1} width={STEP} height={STEP} fill="transparent" />
                  <rect
                    x={x} y={y} width={CELL} height={CELL} rx={2.5}
                    fill={`var(--heat-${level(stats.get(day)?.worked ?? 0)})`}
                    stroke={hover?.day === day ? 'var(--ink)' : 'none'}
                  />
                </g>
              );
            })}
          </svg>
          {hover && (
            <div
              className="pointer-events-none absolute z-10 rounded-md bg-ink px-2 py-1 text-xs whitespace-nowrap text-page"
              style={{
                top: hover.y > 50 ? hover.y - 44 : hover.y + STEP + 4,
                ...(hover.x > width / 2 ? { right: width - hover.x - CELL } : { left: hover.x }),
              }}
            >
              <div className="font-medium">{describe(stats.get(hover.day))}</div>
              <div className="opacity-80">{formatDay(hover.day)}</div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1 text-xs text-muted">
        <span className="mr-1">Items worked on in a day: 0</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="size-3 rounded-[3px]" style={{ background: `var(--heat-${l})` }} />
        ))}
        <span className="ml-1">5+</span>
      </div>
      {studied.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="text-muted">Show as a table</summary>
          <div className="mt-2 max-h-64 overflow-y-auto">
            <table className="w-full text-left tabular-nums">
              <thead className="text-xs text-muted">
                <tr><th className="py-1 font-medium">Day</th><th className="font-medium">Worked on</th><th className="font-medium">Completed</th></tr>
              </thead>
              <tbody>
                {studied.map((d) => (
                  <tr key={d} className="border-t border-line">
                    <td className="py-1">{formatDay(d)}</td><td>{stats.get(d)!.worked}</td><td>{stats.get(d)!.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}

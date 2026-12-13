import type { Progress } from '../lib/progress';

const R = 26;
const LENGTH = 2 * Math.PI * R;

export function ProgressRing({ label, progress }: { label: string; progress: Progress }) {
  const part = progress.completed / (progress.total || 1);
  return (
    <div
      role="progressbar" aria-label={label} aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}
      className="relative grid size-18 shrink-0 place-items-center"
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={R} fill="none" stroke="var(--track)" strokeWidth="6" />
        {part > 0 && (
          <circle
            cx="32" cy="32" r={R} fill="none" stroke="var(--brand)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${part * LENGTH} ${LENGTH}`} className="transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
          />
        )}
      </svg>
      <span className="text-base font-semibold tabular-nums">{progress.percent}%</span>
    </div>
  );
}

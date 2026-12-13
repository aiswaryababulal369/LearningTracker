import type { Progress } from '../lib/progress';

export function ProgressBar({ label, progress }: { label: string; progress: Progress }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={progress.percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-track"
    >
      <div
        className="h-full rounded-full bg-brand transition-[width] motion-reduce:transition-none"
        style={{ width: `${(progress.completed / (progress.total || 1)) * 100}%` }}
      />
    </div>
  );
}

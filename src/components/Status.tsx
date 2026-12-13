import type { ComponentType, CSSProperties } from 'react';
import { STATUS_INFO, STATUSES, type Status } from '../lib/types';
import { CompletedIcon, LearningIcon, NotStartedIcon, PracticingIcon, RevisionIcon } from './Icons';

const ICON: Record<Status, ComponentType<{ className?: string }>> = {
  not_started: NotStartedIcon,
  learning: LearningIcon,
  practicing: PracticingIcon,
  completed: CompletedIcon,
  revision: RevisionIcon,
};

/** Sets --st, the color that everything inside can pick up for this status. */
export const statusColor = (status: Status) => ({ '--st': `var(--st-${status})` }) as CSSProperties;

export function StatusBadge({ status }: { status: Status }) {
  const Icon = ICON[status];
  return (
    <span style={statusColor(status)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--st)/15 py-1 pr-2.5 pl-2 text-xs font-medium text-(--st)">
      <Icon className="size-3.5" />
      {STATUS_INFO[status].label}
    </span>
  );
}

interface Props { label: string; value: Status; onChange(status: Status): void }

/** All five statuses in one track. A colored thumb slides to the one you tap. */
export function StatusTrack({ label, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} style={statusColor(value)} className="relative grid grid-cols-5 rounded-2xl bg-black/30 p-1 ring-1 ring-white/5 ring-inset">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-xl bg-(--st) shadow-[0_6px_20px_-6px_var(--st)] transition-[translate,background-color] duration-300 motion-reduce:transition-none"
        style={{ translate: `${STATUSES.indexOf(value) * 100}% 0` }}
      />
      {STATUSES.map((status) => {
        const Icon = ICON[status];
        const active = status === value;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            aria-label={STATUS_INFO[status].label}
            onClick={() => onChange(status)}
            className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.6875rem] leading-none sm:text-xs ${active ? 'font-semibold text-brand-ink' : 'text-muted hover:text-ink'}`}
          >
            <Icon className="size-5" />
            {status === 'revision' ? 'Revise' : STATUS_INFO[status].label}
          </button>
        );
      })}
    </div>
  );
}

/** The compact version for long lists. */
export function StatusSelect({ label, value, onChange }: Props) {
  return (
    <select
      aria-label={label}
      value={value}
      style={statusColor(value)}
      onChange={(e) => onChange(e.target.value as Status)}
      className="ml-auto min-h-11 w-42 shrink-0 rounded-full border border-(--st)/35 bg-(--st)/12 px-3 text-base font-medium text-(--st) sm:min-h-9 sm:w-38 sm:text-sm"
    >
      {STATUSES.map((status) => (
        <option key={status} value={status} className="bg-sunken text-ink">{STATUS_INFO[status].label}</option>
      ))}
    </select>
  );
}

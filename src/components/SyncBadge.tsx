import { useTracker } from '../store/TrackerProvider';

/** Silent while everything is saved. It only appears when changes have not reached the cloud. */
export function SyncBadge() {
  const { sync, syncError, flush } = useTracker();
  if (sync !== 'offline' && sync !== 'error') return null;
  return (
    <p role="status" title={syncError ?? undefined} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-raised px-3.5 text-xs whitespace-nowrap sm:min-h-11 sm:text-sm">
      <span aria-hidden className="size-1.5 rounded-full bg-danger" />
      {sync === 'offline' ? 'Offline, kept here' : 'Not in the cloud yet'}
      {sync === 'error' && <button className="text-brand underline" onClick={() => void flush()}>Retry</button>}
    </p>
  );
}

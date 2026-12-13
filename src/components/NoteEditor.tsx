import { lazy, Suspense, useId, useState } from 'react';
import { plainLine } from '../lib/text';
import { useTracker } from '../store/TrackerProvider';
import { ChevronIcon, NotesIcon } from './Icons';

// The editor is the largest part of the app, so it only loads when a note is opened.
export const RichNote = lazy(() => import('./RichNote'));

interface Props { syllabusId: string; itemId: string | null; label: string }

/** A collapsible note. While it is closed, its first line shows in the header. */
export function NoteEditor({ syllabusId, itemId, label }: Props) {
  const { data } = useTracker();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const body = data.notes.find((n) => n.syllabus_id === syllabusId && n.item_id === itemId)?.body_md ?? '';
  const firstLine = body.split('\n').map(plainLine).find(Boolean);

  return (
    <div className="overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/5 ring-inset">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-sm focus-visible:-outline-offset-2"
      >
        <NotesIcon className="size-4.5 shrink-0 text-brand" />
        <span className="font-medium">Notes</span>
        <span className="min-w-0 flex-1 truncate text-muted">{!open && (firstLine ?? 'Add a note')}</span>
        <ChevronIcon className={`size-4.5 shrink-0 text-muted transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={panelId} hidden={!open} className="border-t border-line/60">
        {open && (
          <Suspense fallback={<p className="p-4 text-sm text-muted">Opening…</p>}>
            <RichNote syllabusId={syllabusId} itemId={itemId} label={`${label}, text`} />
          </Suspense>
        )}
      </div>
    </div>
  );
}

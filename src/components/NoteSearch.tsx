import { useEffect, useRef, useState } from 'react';
import { plainLine } from '../lib/text';
import { useTracker } from '../store/TrackerProvider';
import { SearchIcon } from './Icons';

/** A lens button. Tapping it opens the search box, with every written note listed below it. */
export function NoteSearch({ onOpen }: { onOpen(syllabusId: string, itemId: string | null): void }) {
  const { data } = useTracker();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const close = () => { setOpen(false); setSearch(''); };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const term = search.trim().toLowerCase();
  const found = !open ? [] : data.notes
    .filter((n) => n.body_md.trim())
    .map((n) => {
      const syllabus = data.syllabi.find((s) => s.id === n.syllabus_id)?.title ?? '';
      const topic = data.items.find((i) => i.id === n.item_id)?.text.replaceAll('`', '');
      const lines = n.body_md.trim().split('\n');
      return {
        ...n, syllabus, title: topic ?? `${syllabus} notepad`,
        line: (term && lines.find((l) => l.toLowerCase().includes(term))) || lines[0],
      };
    })
    .filter((n) => !term || [n.body_md, n.title, n.syllabus].some((t) => t.toLowerCase().includes(term)))
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));

  return (
    <div
      ref={root}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { close(); button.current?.focus(); } }}
    >
      <button ref={button} type="button" aria-label="Search notes" aria-expanded={open} className={`icon-btn ${open ? 'text-brand' : ''}`} onClick={() => (open ? close() : setOpen(true))}>
        <SearchIcon />
      </button>
      {open && (
        <div className="raised absolute inset-x-3 top-full z-10 mt-1 rounded-2xl p-3 sm:left-auto sm:w-96">
          <input
            autoFocus type="search" aria-label="Search notes" placeholder="Search notes"
            className="field" value={search} onChange={(e) => setSearch(e.target.value)}
          />
          {found.length === 0 && <p className="px-3 pt-4 pb-2 text-sm text-muted">{term ? 'No notes match.' : 'You have not written any notes yet.'}</p>}
          <ul className="mt-2 max-h-[45dvh] overflow-y-auto">
            {found.map((n) => (
              <li key={n.id}>
                <button className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-track/60" onClick={() => { onOpen(n.syllabus_id, n.item_id); close(); }}>
                  <span className="block truncate font-medium">{n.title}</span>
                  <span className="block truncate text-muted">{plainLine(n.line)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

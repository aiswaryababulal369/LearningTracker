import { Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Page } from '../components/Layout';
import { NoSyllabi } from '../components/LoadSample';
import { RichNote } from '../components/NoteEditor';
import { NoteSearch } from '../components/NoteSearch';
import { useTracker } from '../store/TrackerProvider';

export function Notes() {
  const { data } = useTracker();
  const [params, setParams] = useSearchParams();

  if (data.syllabi.length === 0) return <Page><h1 className="mb-5 text-3xl font-medium tracking-tight">Notes</h1><NoSyllabi /></Page>;

  const syllabus = data.syllabi.find((s) => s.id === params.get('syllabus')) ?? data.syllabi[0];
  const items = data.items.filter((i) => i.syllabus_id === syllabus.id).sort((a, b) => a.position - b.position);
  const item = items.find((i) => i.id === params.get('item')) ?? null;

  const open = (syllabusId: string, itemId: string | null) => {
    setParams(itemId ? { syllabus: syllabusId, item: itemId } : { syllabus: syllabusId });
  };

  return (
    <div className="mx-auto h-[calc(100dvh-var(--header)-var(--bottom-space)-env(safe-area-inset-top))] min-h-80 max-w-6xl px-3 sm:px-8">
      <h1 className="sr-only">Notes</h1>
      <div className="sheet flex h-full flex-col">
        <div className="relative flex shrink-0 flex-wrap items-center gap-x-1 border-b border-line/70 p-2 sm:gap-2 sm:px-6 sm:py-3">
          <select aria-label="Syllabus" className="picker min-w-0 flex-1 font-medium text-brand sm:max-w-64 sm:flex-none" value={syllabus.id} onChange={(e) => open(e.target.value, null)}>
            {data.syllabi.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <select aria-label="Topic" className="picker min-w-0 max-sm:order-last max-sm:basis-full sm:flex-1" value={item?.id ?? ''} onChange={(e) => open(syllabus.id, e.target.value || null)}>
            <option value="">Whole syllabus</option>
            {data.sections.filter((s) => s.syllabus_id === syllabus.id).sort((a, b) => a.position - b.position).map((s) => (
              <optgroup key={s.id} label={s.title}>
                {items.filter((i) => i.section_id === s.id).map((i) => (
                  <option key={i.id} value={i.id}>{i.text.replaceAll('`', '')}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <NoteSearch onOpen={open} />
        </div>
        <Suspense fallback={<p className="p-6 text-sm text-muted">Opening…</p>}>
          <RichNote
            key={item?.id ?? syllabus.id}
            syllabusId={syllabus.id}
            itemId={item?.id ?? null}
            label={`Notes on ${item?.text ?? syllabus.title}`}
            fullPage
          />
        </Suspense>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Layout';
import { InlineMarkdown } from '../components/Markdown';
import { ProgressBar } from '../components/ProgressBar';
import { StatusSelect } from '../components/Status';
import { progressOf } from '../lib/progress';
import { KIND_LABEL, type Item, type Kind } from '../lib/types';
import { useTracker } from '../store/TrackerProvider';

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

export function SyllabusDetail() {
  const { id } = useParams();
  const { data, deleteSyllabus } = useTracker();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const syllabus = data.syllabi.find((s) => s.id === id);
  if (!syllabus) return <Navigate to="/new" replace />;

  const items = data.items.filter((i) => i.syllabus_id === id).sort(byPosition);
  const sections = data.sections.filter((s) => s.syllabus_id === id).sort(byPosition);
  const progress = progressOf(items);

  const remove = async () => {
    if (!window.confirm(`Delete "${syllabus.title}" with its ${items.length} items and all their notes? This can't be undone.`)) return;
    try {
      await deleteSyllabus(syllabus.id);
      navigate('/new');
    } catch {
      setError('It could not be deleted. Check your connection and try again.');
    }
  };

  return (
    <Page>
      <Link to="/new" className="link text-sm">All syllabi</Link>
      <h1 className="mt-1 text-3xl font-medium tracking-tight">{syllabus.title}</h1>
      {syllabus.priority && <p className="mt-1 text-sm text-muted">Priority: {syllabus.priority}</p>}
      {syllabus.goal && <p className="mt-1 max-w-prose text-sm text-muted">Goal: {syllabus.goal}</p>}
      <div className="my-4 space-y-2">
        <ProgressBar label={`${syllabus.title} progress`} progress={progress} />
        <p className="text-sm text-muted tabular-nums">{progress.completed} of {progress.total} completed · {progress.percent}%</p>
      </div>
      <Link className="btn" to={`/notes?syllabus=${syllabus.id}`}>Open the notepad</Link>

      {sections.map((section) => {
        const own = items.filter((i) => i.section_id === section.id);
        const p = progressOf(own);
        return (
          <section key={section.id} className="card mt-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-semibold">{section.title}</h2>
              <span className="shrink-0 text-sm text-muted tabular-nums">{p.completed} of {p.total}</span>
            </div>
            {groupByKind(own).map(([kind, group]) => (
              <div key={group[0].id}>
                <h3 className="mt-4 mb-1 text-sm text-muted">{KIND_LABEL[kind]}</h3>
                <ul className="divide-y divide-line">
                  {group.map((i) => <ItemRow key={i.id} item={i} />)}
                </ul>
              </div>
            ))}
          </section>
        );
      })}

      <div className="mt-8 border-t border-line pt-4">
        <button className="btn btn-danger" onClick={remove}>Delete this syllabus</button>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </div>
    </Page>
  );
}

function groupByKind(items: Item[]): [Kind, Item[]][] {
  const groups: [Kind, Item[]][] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last?.[0] === item.kind) last[1].push(item);
    else groups.push([item.kind, [item]]);
  }
  return groups;
}

function ItemRow({ item }: { item: Item }) {
  const { data, setStatus } = useTracker();
  const hasNote = data.notes.some((n) => n.item_id === item.id && n.body_md.trim());
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className={`min-w-full flex-1 text-sm sm:min-w-48 ${item.status === 'completed' ? 'text-muted' : ''}`}>
        <InlineMarkdown>{item.text}</InlineMarkdown>
      </span>
      <Link className="link inline-flex min-h-11 items-center text-sm" to={`/notes?syllabus=${item.syllabus_id}&item=${item.id}`} aria-label={`${hasNote ? 'Notes' : 'Add a note'}: ${item.text}`}>
        {hasNote ? 'Notes' : 'Add note'}
      </Link>
      <StatusSelect label={`Status of ${item.text}`} value={item.status} onChange={(s) => setStatus(item.id, s)} />
    </li>
  );
}

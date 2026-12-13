import { Link } from 'react-router-dom';
import { progressOf } from '../lib/progress';
import { useTracker } from '../store/TrackerProvider';
import { ProgressBar } from './ProgressBar';

export function SyllabusList() {
  const { data } = useTracker();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {data.syllabi.map((s) => {
        const progress = progressOf(data.items.filter((i) => i.syllabus_id === s.id));
        return (
          <li key={s.id}>
            <Link to={`/syllabi/${s.id}`} className="card block space-y-3 hover:border-brand">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-medium">{s.title}</span>
                <span className="shrink-0 text-sm text-muted tabular-nums">
                  {progress.completed} of {progress.total} · {progress.percent}%
                </span>
              </div>
              <ProgressBar label={`${s.title} progress`} progress={progress} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

import { Link } from 'react-router-dom';
import { Heatmap } from '../components/Heatmap';
import { Page } from '../components/Layout';
import { ProgressBar } from '../components/ProgressBar';
import { download, exportJson, exportMarkdown } from '../lib/exporter';
import { progressOf, statsByDay, streakOf } from '../lib/progress';
import { supabase } from '../lib/supabase';
import { useTracker } from '../store/TrackerProvider';

export function Profile({ email }: { email: string }) {
  const { data, today, flush, forgetDevice } = useTracker();
  const stats = statsByDay(data.activity);
  const overall = progressOf(data.items);
  const streak = streakOf(stats, today);

  const signOut = async () => {
    const saved = await flush();
    if (!saved && !window.confirm('Some changes have not reached the cloud yet. Signing out now loses them. Sign out anyway?')) return;
    forgetDevice();
    await supabase.auth.signOut({ scope: 'local' });
  };

  return (
    <Page>
      <h1 className="text-3xl font-medium tracking-tight">Profile</h1>
      <p className="mb-5 text-sm text-muted">{email}</p>

      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Topics covered" value={overall.completed} detail={`of ${overall.total}`} />
        <Stat label="Streak" value={streak} detail={streak === 1 ? 'day' : 'days'} />
        <Stat label="Studied on" value={stats.size} detail={stats.size === 1 ? 'day' : 'days'} />
      </dl>

      <section className="card mt-4">
        <h2 className="mb-4 font-semibold">Progress by syllabus</h2>
        {data.syllabi.length === 0 && <p className="text-sm text-muted">No syllabi yet.</p>}
        <ul className="space-y-4">
          {data.syllabi.map((s) => {
            const p = progressOf(data.items.filter((i) => i.syllabus_id === s.id));
            return (
              <li key={s.id}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <Link to={`/syllabi/${s.id}`} className="font-medium hover:underline">{s.title}</Link>
                  <span className="shrink-0 text-muted tabular-nums">{p.completed} of {p.total} · {p.percent}%</span>
                </div>
                <ProgressBar label={`${s.title} progress`} progress={p} />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card mt-4">
        <h2 className="mb-4 font-semibold">Study days</h2>
        <Heatmap stats={stats} today={today} />
      </section>

      <section className="card mt-4">
        <h2 className="font-semibold">Export</h2>
        <p className="mt-1 mb-3 text-sm text-muted">
          JSON holds everything, including daily picks, to-dos and history. Markdown holds your syllabi, statuses and notes, and can be imported again.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => download(`partu-${today}.json`, exportJson(data), 'application/json')}>Download JSON</button>
          <button className="btn" onClick={() => download(`partu-${today}.md`, exportMarkdown(data), 'text/markdown')}>Download markdown</button>
        </div>
      </section>

      <button className="btn mt-8" onClick={signOut}>Sign out</button>
    </Page>
  );
}

function Stat({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="card flex flex-col justify-between max-sm:p-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd><span className="block text-3xl font-medium tracking-tight sm:inline">{value}</span> <span className="text-sm text-muted">{detail}</span></dd>
    </div>
  );
}

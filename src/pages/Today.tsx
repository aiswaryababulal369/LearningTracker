import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { NoSyllabi } from '../components/LoadSample';
import { InlineMarkdown } from '../components/Markdown';
import { NoteEditor } from '../components/NoteEditor';
import { CompletedIcon, FlameIcon, LearningIcon } from '../components/Icons';
import { PartuScene } from '../components/Partu';
import { ProgressRing } from '../components/ProgressRing';
import { Todos } from '../components/Todos';
import { StatusBadge, statusColor, StatusTrack } from '../components/Status';
import { USER_NAME } from '../lib/brand';
import { formatDay, timeLeftToday } from '../lib/dates';
import { moodOf, type Mood } from '../lib/mood';
import { lastPickBefore } from '../lib/picker';
import { progressOf, statsByDay, streakOf } from '../lib/progress';
import { KIND_LABEL, type Syllabus } from '../lib/types';
import { useTracker } from '../store/TrackerProvider';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function whatPartuSays(mood: Mood, left: number): string | null {
  if (mood === 'anxious') return left === 1 ? 'Meow… a topic is waiting for us' : `Meow… ${left} topics are waiting for us`;
  if (mood === 'cheering') return 'Yes yes! Keep going!';
  return mood === 'celebrating' ? 'We did it!' : null;
}

function TimeLeft() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5_000);
    return () => clearInterval(timer);
  }, []);
  return <>{timeLeftToday(now)}</>;
}

export function Today() {
  const { data, today } = useTracker();
  const stats = statsByDay(data.activity);
  const streak = streakOf(stats, today);
  const picks = data.picks.filter((p) => p.date === today);
  const done = picks.filter((p) => data.items.find((i) => i.id === p.item_id)?.status === 'completed').length;
  const left = picks.length - done;
  const touchedIds = new Set(stats.get(today)?.itemIds);
  const touched = data.items.filter((i) => touchedIds.has(i.id));
  const mood = moodOf(data.items.filter((i) => picks.some((p) => p.item_id === i.id)), touchedIds);
  const allDone = mood === 'celebrating';

  return (
    <>
      <section>
        <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-5 px-4 pb-8 sm:grid-cols-[2fr_3fr] sm:px-8 sm:pt-2 sm:pb-12">
          <PartuScene mood={mood} says={whatPartuSays(mood, left)} />
          <div className="text-center sm:text-left">
            <p className="text-sm text-muted sm:text-base">{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="text-sky-fade mx-auto w-fit pb-1 text-5xl font-medium tracking-tight sm:mx-0 sm:text-7xl">Hi {USER_NAME}</h1>
            <p className="mx-auto mt-2 max-w-md text-balance sm:mx-0 sm:text-lg">
              {picks.length === 0 ? 'Add a syllabus and I will pick a topic for you every day.'
                : allDone ? 'Everything for today is done. Enjoy the rest of your day.'
                : <>You have <strong className="font-semibold text-brand"><TimeLeft /></strong> left today to complete {left === 1 ? 'this topic' : `these ${left} topics`}.</>}
            </p>
            {data.syllabi.length > 0 && (
              <dl className="mt-6 grid grid-cols-3 gap-2.5 sm:max-w-lg sm:gap-3">
                <Stat Icon={CompletedIcon} label="Done today" value={`${done} of ${picks.length}`} />
                <Stat Icon={FlameIcon} label="Streak" value={plural(streak, 'day')} />
                <Stat Icon={LearningIcon} label="Covered" value={`${progressOf(data.items).percent}%`} />
              </dl>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-2 sm:px-8">
        <div className="mb-10"><Todos /></div>
        {data.syllabi.length === 0 ? <NoSyllabi /> : (
          <>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">{allDone ? 'Completed today' : 'Complete these today'}</h2>
            <div className={`grid grid-cols-1 items-start gap-4 sm:gap-5 ${data.syllabi.length > 1 ? 'lg:grid-cols-2 lg:*:last:odd:col-span-2' : ''}`}>
              {data.syllabi.map((s) => <TopicCard key={s.id} syllabus={s} />)}
            </div>
            <section className="mt-10">
              <h2 className="mb-3 text-lg font-medium">Covered today</h2>
              {touched.length === 0 ? (
                <p className="text-sm text-muted">Nothing yet. Topics show up here when you change their status.</p>
              ) : (
                <ul className="card divide-y divide-line/60 py-1! text-sm">
                  {touched.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-4 py-3">
                      <span className="min-w-0">
                        <InlineMarkdown>{i.text}</InlineMarkdown>
                        <span className="block text-xs text-muted">{data.syllabi.find((s) => s.id === i.syllabus_id)?.title}</span>
                      </span>
                      <StatusBadge status={i.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}

function Stat({ Icon, label, value }: { Icon: ComponentType<{ className?: string }>; label: string; value: ReactNode }) {
  return (
    <div className="glass flex flex-col-reverse items-center gap-0.5 px-2 py-3 sm:items-start sm:px-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-xl">
        <Icon className="size-4.5 text-brand sm:size-5" />
        {value}
      </dd>
    </div>
  );
}

function TopicCard({ syllabus }: { syllabus: Syllabus }) {
  const { data, today, setStatus } = useTracker();
  const progress = progressOf(data.items.filter((i) => i.syllabus_id === syllabus.id));
  const pick = data.picks.find((p) => p.syllabus_id === syllabus.id && p.date === today);
  const item = data.items.find((i) => i.id === pick?.item_id);
  const section = data.sections.find((s) => s.id === item?.section_id);
  const last = lastPickBefore(data.picks, syllabus.id, today);
  const isRolledOver = item && last?.item_id === item.id && item.status !== 'completed';

  return (
    <article className="topic" style={statusColor(item?.status ?? 'not_started')}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to={`/syllabi/${syllabus.id}`} className="inline-flex min-h-8 items-center text-sm font-medium text-brand hover:underline">{syllabus.title}</Link>
          {item && (
            <>
              <h3 className="text-xl font-medium tracking-tight text-balance sm:text-2xl"><InlineMarkdown>{item.text}</InlineMarkdown></h3>
              <p className="mt-1.5 text-sm text-muted">
                {section?.title} · {KIND_LABEL[item.kind]}
                {isRolledOver && ` · Carried over from ${formatDay(last.date)}`}
              </p>
            </>
          )}
        </div>
        <div className="text-center">
          <ProgressRing label={`${syllabus.title} progress`} progress={progress} />
          <p className="mt-1 text-xs whitespace-nowrap text-muted tabular-nums">{progress.completed} of {progress.total}</p>
        </div>
      </div>
      {item ? (
        <>
          <StatusTrack label={`Status of ${item.text}`} value={item.status} onChange={(s) => setStatus(item.id, s)} />
          <NoteEditor key={item.id} syllabusId={syllabus.id} itemId={item.id} label={`Notes on ${item.text}`} />
        </>
      ) : (
        <p className="text-muted">
          {progress.completed === progress.total ? 'Every item is completed.' : 'Nothing is due today.'}
        </p>
      )}
    </article>
  );
}

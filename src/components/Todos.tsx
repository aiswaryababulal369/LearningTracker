import { useState, type FormEvent } from 'react';
import { addDays, formatDay, type Day } from '../lib/dates';
import { progressFrom } from '../lib/progress';
import { dayState, MAX_TODO, overdue, todosOn, weekOf, type DayState } from '../lib/todos';
import type { Todo } from '../lib/types';
import { useTracker } from '../store/TrackerProvider';
import setupSql from '../../supabase/migrations/20261214200000_todo.sql?raw';
import { CopyText } from './CopyText';
import { CalendarIcon, ChevronIcon, NewIcon, TrashIcon } from './Icons';
import { ProgressBar } from './ProgressBar';

/** The to-do list of one day, with a week strip to check any other day. */
export function Todos() {
  const { data, today, addTodo } = useTracker();
  const [chosen, setChosen] = useState<Day | null>(null); // null follows today, also past midnight
  const [text, setText] = useState('');
  const day = chosen ?? today;
  const go = (next: Day) => setChosen(next === today ? null : next);

  if (data.todosMissing) return <TodoSetup />;

  const list = todosOn(data.todos, day);
  const progress = progressFrom(list.filter((t) => t.done_at).length, list.length);
  const late = day === today ? overdue(data.todos, today) : [];
  const isPast = day < today;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addTodo(day, text.trim());
    setText('');
  };

  return (
    <section aria-label="To-do list" className="card space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium tracking-tight">To-do</h2>
          <p className="mt-0.5 text-sm text-muted">
            {day === today && 'Today, '}{formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {day !== today && <button type="button" className="btn px-4" onClick={() => setChosen(null)}>Today</button>}
          <DateJump day={day} onChange={go} />
        </div>
      </div>

      <WeekStrip day={day} onChange={go} />

      <div>
        <p className="mb-2 flex justify-between text-sm tabular-nums">
          <span className="text-muted">
            {list.length === 0 ? (isPast ? 'Nothing was planned for this day' : 'Nothing planned yet')
              : progress.completed === progress.total ? 'All done!'
              : `${progress.completed} of ${progress.total} done`}
          </span>
          <span className="font-semibold">{progress.percent}%</span>
        </p>
        <ProgressBar label="To-dos done" progress={progress} />
      </div>

      {late.length > 0 && <Overdue todos={late} />}

      {list.length > 0 && (
        <ul aria-label={`To-dos for ${formatDay(day)}`} className="space-y-2">
          {list.map((t) => <TodoRow key={t.id} todo={t} />)}
        </ul>
      )}

      {!isPast && (
        <form onSubmit={submit} className="flex gap-2">
          <input
            className="field" aria-label="New to-do" maxLength={MAX_TODO} enterKeyHint="done"
            placeholder={day === today ? 'What needs doing?' : `For ${formatDay(day)}`}
            value={text} onChange={(e) => setText(e.target.value)}
          />
          <button className="btn btn-primary gap-1.5 px-4" disabled={!text.trim()}><NewIcon className="size-4.5" />Add</button>
        </form>
      )}
    </section>
  );
}

const STATE_TEXT: Record<DayState, string> = { empty: 'nothing planned', open: 'to-dos left', done: 'all done', overdue: 'overdue to-dos' };
const STATE_DOT: Record<DayState, string> = { empty: 'bg-transparent', open: 'bg-brand', done: 'bg-ok', overdue: 'bg-danger' };

function WeekStrip({ day, onChange }: { day: Day; onChange(day: Day): void }) {
  const { data, today } = useTracker();
  return (
    <div>
      <div className="flex items-center gap-0.5 sm:gap-2">
        <button type="button" className="icon-btn max-sm:-ml-3 max-sm:w-8" aria-label="Previous week" onClick={() => onChange(addDays(day, -7))}><ChevronIcon className="size-5 rotate-90" /></button>
        <div role="group" aria-label="Choose a day" className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
          {weekOf(day).map((d) => {
            const state = dayState(data.todos, d, today);
            const selected = d === day;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={selected}
                aria-current={d === today ? 'date' : undefined}
                aria-label={`${formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${STATE_TEXT[state]}`}
                onClick={() => onChange(d)}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl ring-inset ${
                  selected ? 'bg-brand text-brand-ink' : 'bg-black/25 hover:bg-raised'} ${
                  d === today ? 'ring-2 ring-brand' : 'ring-1 ring-white/5'}`}
              >
                <span className={`text-[0.6875rem] leading-none ${selected ? '' : d === today ? 'text-brand' : 'text-muted'}`}>{formatDay(d, { weekday: 'short' })}</span>
                <span className="text-base leading-none font-semibold tabular-nums">{Number(d.slice(8))}</span>
                <span aria-hidden className={`size-1.5 rounded-full ${selected && state !== 'empty' ? 'bg-brand-ink' : STATE_DOT[state]}`} />
              </button>
            );
          })}
        </div>
        <button type="button" className="icon-btn max-sm:-mr-3 max-sm:w-8" aria-label="Next week" onClick={() => onChange(addDays(day, 7))}><ChevronIcon className="size-5 -rotate-90" /></button>
      </div>
      <p aria-hidden className="mt-2.5 flex justify-center gap-4 text-xs text-muted">
        {([['open', 'To do'], ['done', 'All done'], ['overdue', 'Overdue']] as const).map(([state, label]) => (
          <span key={state} className="inline-flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${STATE_DOT[state]}`} />{label}</span>
        ))}
      </p>
    </div>
  );
}

/** The device's own calendar, behind an icon, to jump to any date. */
function DateJump({ day, onChange }: { day: Day; onChange(day: Day): void }) {
  return (
    <label className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-raised hover:bg-track has-focus-visible:outline-2 has-focus-visible:outline-brand">
      <CalendarIcon className="size-5" />
      <input
        type="date" aria-label="Go to a date" value={day} className="date-jump"
        onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
      />
    </label>
  );
}

function Overdue({ todos }: { todos: Todo[] }) {
  const { today, moveTodos } = useTracker();
  return (
    <div className="rounded-2xl border border-danger/30 bg-danger/8 p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="font-medium text-danger">{todos.length} overdue</h3>
        <button type="button" className="link min-h-11 text-sm" onClick={() => moveTodos(todos, today)}>
          {todos.length === 1 ? 'Move to today' : 'Move all to today'}
        </button>
      </div>
      <ul aria-label="Overdue to-dos" className="space-y-2">{todos.map((t) => <TodoRow key={t.id} todo={t} showDate />)}</ul>
    </div>
  );
}

function TodoRow({ todo, showDate = false }: { todo: Todo; showDate?: boolean }) {
  const { today, toggleTodo, deleteTodo } = useTracker();
  const isLate = !todo.done_at && todo.date < today;
  return (
    <li className="flex items-center rounded-2xl bg-black/25 ring-1 ring-white/5 ring-inset">
      <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-4">
        <input type="checkbox" className="tick" checked={todo.done_at !== null} onChange={() => toggleTodo(todo)} />
        <span className="min-w-0 break-words">
          <span className={todo.done_at ? 'text-muted line-through' : ''}>{todo.text}</span>
          {isLate && <span className="block text-xs text-danger">{showDate ? `From ${formatDay(todo.date)}` : 'Overdue'}</span>}
        </span>
      </label>
      <button type="button" className="icon-btn text-muted hover:text-danger" aria-label={`Delete ${todo.text}`} onClick={() => deleteTodo(todo)}><TrashIcon className="size-4.5" /></button>
    </li>
  );
}

/** Shown until the to-do table exists in the user's Supabase project. */
function TodoSetup() {
  const { refresh } = useTracker();
  const [checking, setChecking] = useState(false);
  return (
    <section className="card">
      <h2 className="text-2xl font-medium tracking-tight">Turn on your to-do list</h2>
      <p className="mt-1 text-sm text-muted">
        Your to-dos need one new table in your database. Copy this,{' '}
        <a className="link" href="https://supabase.com/dashboard/project/_/sql/new" target="_blank" rel="noreferrer">open the Supabase SQL editor</a>,
        paste it and press Run. You only do this once.
      </p>
      <CopyText text={setupSql.trim()} name="SQL" />
      <button type="button" className="btn mt-3 max-sm:w-full" disabled={checking} onClick={() => { setChecking(true); void refresh().finally(() => setChecking(false)); }}>
        {checking ? 'Checking…' : 'I ran it, check again'}
      </button>
    </section>
  );
}

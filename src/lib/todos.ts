import { addDays, fromDay, type Day } from './dates';
import type { Todo } from './types';

export const MAX_TODO = 300;

const inOrder = (todos: Todo[]) =>
  [...todos].sort((a, b) => a.date.localeCompare(b.date) || Date.parse(a.created_at) - Date.parse(b.created_at));

export const todosOn = (todos: Todo[], day: Day) => inOrder(todos.filter((t) => t.date === day));

/** Unfinished to-dos from before today, oldest first. */
export const overdue = (todos: Todo[], today: Day) => inOrder(todos.filter((t) => t.date < today && !t.done_at));

/** The seven days, Monday first, of the week that holds `day`. */
export function weekOf(day: Day): Day[] {
  const monday = addDays(day, -((fromDay(day).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export type DayState = 'empty' | 'open' | 'done' | 'overdue';

export function dayState(todos: Todo[], day: Day, today: Day): DayState {
  const list = todos.filter((t) => t.date === day);
  if (list.length === 0) return 'empty';
  if (list.every((t) => t.done_at)) return 'done';
  return day < today ? 'overdue' : 'open';
}

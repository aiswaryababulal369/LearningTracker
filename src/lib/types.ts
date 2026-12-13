export const STATUSES = ['not_started', 'learning', 'practicing', 'completed', 'revision'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_INFO: Record<Status, { label: string; mark: string }> = {
  not_started: { label: 'Not started', mark: ' ' },
  learning: { label: 'Learning', mark: '~' },
  practicing: { label: 'Practicing', mark: 'P' },
  completed: { label: 'Completed', mark: 'x' },
  revision: { label: 'Needs revision', mark: 'R' },
};

export type Kind = 'topic' | 'exercise' | 'interview' | 'criteria';
export const KIND_LABEL: Record<Kind, string> = {
  topic: 'Topics to Learn',
  exercise: 'Practical Exercises',
  interview: 'Interview',
  criteria: 'Criteria',
};

export interface Syllabus {
  id: string;
  title: string;
  priority: string | null;
  goal: string | null;
  created_at: string;
}
export interface Section {
  id: string;
  syllabus_id: string;
  title: string;
  position: number;
}
export interface Item {
  id: string;
  syllabus_id: string;
  section_id: string;
  kind: Kind;
  text: string;
  position: number;
  status: Status;
  status_changed_at: string | null;
  completed_at: string | null;
}
export interface DailyPick {
  id: string;
  date: string;
  syllabus_id: string;
  item_id: string;
}
export interface Note {
  id: string;
  syllabus_id: string;
  item_id: string | null;
  body_md: string;
  updated_at: string;
}
export interface Activity {
  id: string;
  item_id: string | null;
  from_status: Status;
  to_status: Status;
  at: string;
}

/** One thing to do on one day. Nothing to do with the topics of a syllabus. */
export interface Todo {
  id: string;
  date: string;
  text: string;
  done_at: string | null;
  created_at: string;
}

export interface TrackerData {
  syllabi: Syllabus[];
  sections: Section[];
  items: Item[];
  picks: DailyPick[];
  notes: Note[];
  activity: Activity[];
  todos: Todo[];
  /** The to-do table came later: true until its migration has been run. */
  todosMissing: boolean;
}

export const EMPTY_DATA: TrackerData = {
  syllabi: [], sections: [], items: [], picks: [], notes: [], activity: [], todos: [], todosMissing: false,
};

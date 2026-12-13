import type { ReactNode } from 'react';

const icon = (paths: ReactNode) => ({ className = 'size-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
);

export const TodayIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.500v5l3 2" /></>);
export const NewIcon = icon(<><circle cx="12" cy="12" r="8.500" /><path d="M12 8.500v7M8.500 12h7" /></>);
export const NotesIcon = icon(<><path d="M6 3.500h8l4 4v13H6z" /><path d="M9 11h6M9 15h6" /></>);
export const ProfileIcon = icon(<><circle cx="12" cy="8.500" r="4" /><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500" /></>);
export const ChevronIcon = icon(<path d="M6 9.500l6 6 6-6" />);
export const SearchIcon = icon(<><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4.500 4.500" /></>);
export const BulletsIcon = icon(<><path d="M9 6.500h11M9 12h11M9 17.500h11" /><path d="M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01" strokeWidth="3" /></>);
export const NumbersIcon = icon(<path d="M10 6.500h10M10 12h10M10 17.500h10M4 5l1.500-1v5M3.800 14.500q2.700-1.500 2.700.5 0 1-2.700 3.500h3" />);
export const ChecklistIcon = icon(<path d="M3.500 6.500L5 8l3-3.500M3.500 16L5 17.500 8 14M11.500 6.500H20M11.500 16H20" />);
export const QuoteIcon = icon(<path d="M5 5v14M9.500 7.500H20M9.500 12H20M9.500 16.500h6.500" />);
export const CodeIcon = icon(<path d="M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5" />);
export const LinkIcon = icon(<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.300 1.300M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.300-1.300" />);
export const UndoIcon = icon(<path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5 5 0 0 1 0 10h-3" />);
export const RedoIcon = icon(<path d="M15.500 5L20 9.500 15.500 14M19.500 9.500H10a5 5 0 0 0 0 10h3" />);
export const CopyIcon = icon(<><rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500" /><path d="M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6.500A2.500 2.500 0 0 0 4 6v6.500A2.500 2.500 0 0 0 6.500 15h2" /></>);
export const FlameIcon = icon(<path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.3 1.500 1 2.200 2 2.500-.3-3.500 0-6.500 1.500-9Z" />);
export const NotStartedIcon = icon(<circle cx="12" cy="12" r="8" strokeDasharray="3.200 3.100" />);
export const LearningIcon = icon(<path d="M12 7c-2-1.600-4.500-2-8-2v13c3.500 0 6 .4 8 2 2-1.600 4.500-2 8-2V5c-3.500 0-6 .4-8 2ZM12 7v13" />);
export const PracticingIcon = icon(<path d="M6.500 7.500v9M3.500 9.500v5M17.500 7.500v9M20.500 9.500v5M6.500 12h11" />);
export const CompletedIcon = icon(<><circle cx="12" cy="12" r="8.500" /><path d="M8.200 12.300l2.600 2.600 5-5.400" /></>);
export const RevisionIcon = icon(<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4.500V9H15" />);
export const CalendarIcon = icon(<><rect x="4" y="5.500" width="16" height="14.500" rx="3" /><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" /></>);
export const TrashIcon = icon(<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10.500 11v5M13.500 11v5" />);

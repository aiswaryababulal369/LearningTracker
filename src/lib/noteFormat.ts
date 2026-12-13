import { Image } from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import StarterKit from '@tiptap/starter-kit';

/**
 * What a note can hold. Notes are stored as markdown, so everything markdown can say must be
 * listed here (tables and images too), or the editor would drop it when the note is next saved.
 * Underline is left out because markdown has no way to store it.
 */
export const noteExtensions = [
  StarterKit.configure({ underline: false, heading: { levels: [1, 2, 3, 4, 5, 6] }, link: { openOnClick: false, defaultProtocol: 'https' } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit,
  Image.configure({ inline: true }),
];

/** `breaks` keeps a single line break as a line break, the way a notepad does. */
export const markedOptions = { gfm: true, breaks: true };

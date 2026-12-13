import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { markedOptions, noteExtensions } from '../lib/noteFormat';
import { countWords } from '../lib/text';
import { useTracker } from '../store/TrackerProvider';
import { BulletsIcon, ChecklistIcon, CodeIcon, LinkIcon, NumbersIcon, QuoteIcon, RedoIcon, UndoIcon } from './Icons';

interface Props {
  syllabusId: string;
  itemId: string | null;
  label: string;
  /** The whole Notes screen, with ruled lines and a word count. Otherwise it fits inside a card. */
  fullPage?: boolean;
}

/** A formatted note. What you see is what you get; it is stored as markdown. */
export default function RichNote({ syllabusId, itemId, label, fullPage = false }: Props) {
  const { data, setNote } = useTracker();
  const body = data.notes.find((n) => n.syllabus_id === syllabusId && n.item_id === itemId)?.body_md ?? '';
  const shown = useRef(body); // the markdown the editor currently stands for
  const leaving = useRef(false);

  const editor = useEditor({
    // Created once on screen: an editor made during rendering can be thrown away before it gets there.
    immediatelyRender: false,
    extensions: [...noteExtensions, Placeholder.configure({ placeholder: 'Start typing…' }), Markdown.configure({ markedOptions })],
    content: body,
    contentType: 'markdown',
    // Ready to type with a keyboard; on a phone this would throw the on-screen keyboard up uninvited.
    autofocus: window.matchMedia('(pointer: fine)').matches ? 'end' : false,
    onUpdate: ({ editor: e }) => {
      shown.current = e.getMarkdown();
      setNote(syllabusId, itemId, shown.current);
    },
    editorProps: {
      attributes: { 'aria-label': label, 'aria-multiline': 'true', role: 'textbox', class: 'note-text' },
      handleKeyDown: (view, event) => {
        // Tab indents, as in a notepad. Esc first lets keyboard users tab out of the note.
        if (event.key === 'Escape') leaving.current = true;
        else if (event.key === 'Tab' && !event.shiftKey && !leaving.current) return indent(editorRef.current, view);
        else if (event.key !== 'Shift') leaving.current = false;
        return false;
      },
    },
  });
  const editorRef = useRef<Editor | null>(null);
  editorRef.current = editor;

  // The note changed somewhere else, such as on your phone: show that version.
  useEffect(() => {
    if (!editor || body === shown.current) return;
    shown.current = body;
    editor.commands.setContent(body, { contentType: 'markdown', emitUpdate: false });
  }, [body, editor]);

  if (!editor) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Toolbar editor={editor} />
      <div className={fullPage ? 'min-h-0 flex-1 overflow-y-auto' : 'max-h-96 overflow-y-auto'}>
        <EditorContent editor={editor} className={fullPage ? 'ruled min-h-full' : 'note-compact'} />
      </div>
      {fullPage && <WordCount editor={editor} />}
    </div>
  );
}

function WordCount({ editor }: { editor: Editor }) {
  const words = useEditorState({ editor, selector: ({ editor: e }) => countWords(e.getText()) });
  return (
    <p className="shrink-0 border-t border-line/70 px-5 py-2.5 text-xs text-muted tabular-nums sm:px-10">
      {words} {words === 1 ? 'word' : 'words'}
    </p>
  );
}

function indent(editor: Editor | null, view: Editor['view']): boolean {
  if (!editor || editor.isActive('table')) return false;
  if (editor.isActive('taskItem')) editor.commands.sinkListItem('taskItem');
  else if (editor.isActive('listItem')) editor.commands.sinkListItem('listItem');
  // Markdown drops plain spaces at the start of a line, so text is indented with fixed ones.
  else view.dispatch(view.state.tr.insertText(editor.isActive('codeBlock') ? '    ' : ' '.repeat(4)));
  return true;
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linking, setLinking] = useState(false);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), strike: e.isActive('strike'), code: e.isActive('code'),
      h1: e.isActive('heading', { level: 1 }), h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }),
      bullets: e.isActive('bulletList'), numbers: e.isActive('orderedList'), tasks: e.isActive('taskList'),
      quote: e.isActive('blockquote'), block: e.isActive('codeBlock'), link: e.isActive('link'),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  return (
    <div className="shrink-0 border-b border-line/70">
      <div role="toolbar" aria-label="Formatting" className="toolbar">
        <Tool label="Bold" on={on.bold} act={() => run().toggleBold().run()}><b>B</b></Tool>
        <Tool label="Italic" on={on.italic} act={() => run().toggleItalic().run()}><i className="font-serif text-base">I</i></Tool>
        <Tool label="Strikethrough" on={on.strike} act={() => run().toggleStrike().run()}><s>S</s></Tool>
        <Gap />
        <Tool label="Heading 1" on={on.h1} act={() => run().toggleHeading({ level: 1 }).run()}>H1</Tool>
        <Tool label="Heading 2" on={on.h2} act={() => run().toggleHeading({ level: 2 }).run()}>H2</Tool>
        <Tool label="Heading 3" on={on.h3} act={() => run().toggleHeading({ level: 3 }).run()}>H3</Tool>
        <Gap />
        <Tool label="Bullet list" on={on.bullets} act={() => run().toggleBulletList().run()}><BulletsIcon /></Tool>
        <Tool label="Numbered list" on={on.numbers} act={() => run().toggleOrderedList().run()}><NumbersIcon /></Tool>
        <Tool label="Checklist" on={on.tasks} act={() => run().toggleTaskList().run()}><ChecklistIcon /></Tool>
        <Gap />
        <Tool label="Quote" on={on.quote} act={() => run().toggleBlockquote().run()}><QuoteIcon /></Tool>
        <Tool label="Inline code" on={on.code} act={() => run().toggleCode().run()}><CodeIcon /></Tool>
        <Tool label="Code block" on={on.block} act={() => run().toggleCodeBlock().run()}><span className="font-mono text-xs">{'{ }'}</span></Tool>
        <Tool label="Link" on={on.link} act={() => setLinking(!linking)}><LinkIcon /></Tool>
        <Gap />
        <Tool label="Undo" disabled={!on.undo} act={() => run().undo().run()}><UndoIcon /></Tool>
        <Tool label="Redo" disabled={!on.redo} act={() => run().redo().run()}><RedoIcon /></Tool>
      </div>
      {linking && <LinkForm editor={editor} close={() => setLinking(false)} />}
    </div>
  );
}

function LinkForm({ editor, close }: { editor: Editor; close(): void }) {
  const [url, setUrl] = useState<string>(editor.getAttributes('link').href ?? '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const typed = url.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!typed) chain.unsetLink().run();
    else {
      const href = /^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`;
      if (editor.state.selection.empty && !editor.isActive('link')) {
        // The plain space after it lets you carry on typing outside the link.
        chain.insertContent([{ type: 'text', text: typed, marks: [{ type: 'link', attrs: { href } }] }, { type: 'text', text: ' ' }]).run();
      } else chain.setLink({ href }).run();
    }
    close();
  };

  return (
    <form onSubmit={submit} className="flex gap-2 px-3 pb-3 sm:px-6">
      <input
        autoFocus className="field" inputMode="url" aria-label="Link address" placeholder="Paste a link, or leave empty to remove it"
        value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      />
      <button className="btn btn-primary">Apply</button>
    </form>
  );
}

const Gap = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;

function Tool({ label, on, disabled, act, children }: { label: string; on?: boolean; disabled?: boolean; act(): void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault() /* keeps the text selected */}
      onClick={act}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-medium disabled:opacity-35 sm:size-9 ${on ? 'bg-brand text-brand-ink' : 'text-ink/85 hover:bg-raised'}`}
    >
      {children}
    </button>
  );
}

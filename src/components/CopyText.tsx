import { useRef, useState } from 'react';
import { CompletedIcon, CopyIcon } from './Icons';

/** A block of text to take elsewhere, with a button that copies all of it. */
export function CopyText({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const block = useRef<HTMLPreElement>(null);
  const done = copied === text;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setBlocked(false);
    } catch {
      // The browser said no: select it, so it can be copied by hand.
      if (block.current) window.getSelection()?.selectAllChildren(block.current);
      setBlocked(true);
    }
  };

  return (
    <>
      <pre ref={block} tabIndex={0} aria-label={name} className="mt-4 max-h-64 overflow-y-auto rounded-2xl bg-black/30 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink/85 ring-1 ring-white/5 ring-inset">{text}</pre>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className="btn btn-primary gap-2 max-sm:w-full" onClick={() => void copy()}>
          {done ? <CompletedIcon className="size-4.5" /> : <CopyIcon className="size-4.5" />}
          {done ? 'Copied' : `Copy ${name}`}
        </button>
        <p role="status" className="text-sm text-muted empty:hidden">{blocked && `Your browser blocked copying. The ${name} is selected, so copy it yourself.`}</p>
      </div>
    </>
  );
}

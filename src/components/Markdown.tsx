import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-note">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

/** A topic's text on one line: `code` and *emphasis* are shown, block formatting is not. */
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown allowedElements={['code', 'em', 'strong']} unwrapDisallowed>
      {children}
    </ReactMarkdown>
  );
}

import type { Blockquote, Heading, List } from 'mdast';
import { toString } from 'mdast-util-to-string';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type { Kind, Status } from './types';

export interface ParsedItem { kind: Kind; text: string; status: Status }
export interface ParsedSection { title: string; items: ParsedItem[] }
export interface ParsedSyllabus {
  title: string;
  priority: string | null;
  goal: string | null;
  sections: ParsedSection[];
}
export interface ParseResult { syllabi: ParsedSyllabus[]; errors: string[]; warnings: string[] }

const MARKS: Record<string, Status> = {
  ' ': 'not_started', '~': 'learning', p: 'practicing', x: 'completed', r: 'revision',
};

/** The kind an item gets from its "## " section when there is no "### " heading above it. */
export function kindForSection(title: string): Kind {
  if (/interview/i.test(title)) return 'interview';
  if (/criteria/i.test(title)) return 'criteria';
  return 'topic';
}

export function kindForHeading(title: string, sectionTitle: string): Kind {
  if (/exercise|practice|practical/i.test(title)) return 'exercise';
  if (/interview/i.test(title)) return 'interview';
  if (/criteria/i.test(title)) return 'criteria';
  if (/topic/i.test(title)) return 'topic';
  return kindForSection(sectionTitle);
}

export function parseSyllabi(markdown: string): ParseResult {
  // Plain remark, without the GFM plugin: GFM only knows [ ] and [x], and would
  // swallow those while leaving [~], [P] and [R] behind as text.
  const source = markdown.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const root = unified().use(remarkParse).parse(source);

  // AI chats often answer inside a ``` block: read what is in it.
  if (!root.children.some((n) => n.type === 'heading')) {
    const block = root.children.find((n) => n.type === 'code' && /^#\s/m.test(n.value));
    if (block?.type === 'code') return parseSyllabi(block.value);
  }

  const syllabi: ParsedSyllabus[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  let syllabus: ParsedSyllabus | null = null;
  let section: ParsedSection | null = null;
  let kind: Kind = 'topic';
  let orphans = 0;
  let plainBullets = 0;

  const raw = (node: { position?: { start: { offset?: number }; end: { offset?: number } } }) =>
    source.slice(node.position?.start.offset, node.position?.end.offset);

  const onHeading = (node: Heading) => {
    const title = toString(node).trim();
    if (node.depth === 1) {
      syllabus = { title, priority: null, goal: null, sections: [] };
      if (title) syllabi.push(syllabus);
      else errors.push('A "# " heading has no title.');
      section = null;
      kind = 'topic';
    } else if (node.depth === 2) {
      section = { title: title || 'Untitled section', items: [] };
      syllabus?.sections.push(section);
      kind = kindForSection(title);
    } else if (node.depth === 3) {
      kind = kindForHeading(title, section?.title ?? '');
    }
  };

  // "> **Priority:** Critical\" lines. A line that does not start a new field continues the last one.
  const onQuote = (node: Blockquote) => {
    if (!syllabus || syllabus.sections.length > 0) return;
    let field: 'priority' | 'goal' | null = null;
    for (const line of raw(node).split('\n')) {
      const text = line.replace(/^\s*>\s?/, '').replace(/\\\s*$/, '').trim();
      const match = /^\*\*(.+?):?\*\*:?\s*(.*)$/.exec(text);
      if (match) {
        const name = match[1].toLowerCase();
        field = name === 'priority' || name === 'goal' ? name : null;
        if (field) syllabus[field] = match[2] || null;
      } else if (field && text) {
        syllabus[field] = [syllabus[field], text].filter(Boolean).join(' ');
      }
    }
  };

  const onList = (list: List) => {
    for (const li of list.children) {
      const first = li.children[0];
      if (first?.type === 'paragraph') {
        const text = raw(first).replace(/\s*\n\s*/g, ' ').trim();
        const match = /^\[(.)\]\s+(.+)$/.exec(text);
        if (!match) {
          plainBullets++;
        } else if (!syllabus) {
          orphans++;
        } else {
          const status = MARKS[match[1].toLowerCase()];
          if (!status) warnings.push(`Unknown status [${match[1]}] on "${match[2]}". It will be imported as Not started.`);
          if (!section) {
            section = { title: 'General', items: [] };
            syllabus.sections.push(section);
          }
          section.items.push({ kind, text: match[2], status: status ?? 'not_started' });
        }
      }
      for (const child of li.children) if (child.type === 'list') onList(child);
    }
  };

  for (const node of root.children) {
    if (node.type === 'heading') onHeading(node);
    else if (node.type === 'blockquote') onQuote(node);
    else if (node.type === 'list') onList(node);
  }

  if (orphans > 0 || (syllabi.length === 0 && errors.length === 0)) {
    errors.push('Start the syllabus with a title on its own line, like "# Core Java".');
  }
  if (plainBullets > 0) {
    warnings.push(`${plainBullets} list ${plainBullets === 1 ? 'line has' : 'lines have'} no checkbox and will be skipped. Items look like "- [ ] Topic".`);
  }
  for (const s of syllabi) {
    s.sections = s.sections.filter((sec) => sec.items.length > 0);
    if (s.sections.length === 0) errors.push(`"${s.title}" has no items. Add lines like "- [ ] Topic".`);
  }
  return { syllabi, errors, warnings };
}

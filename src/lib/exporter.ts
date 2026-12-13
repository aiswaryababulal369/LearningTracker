import { kindForSection } from './parser';
import { KIND_LABEL, STATUS_INFO, type Kind, type Note, type TrackerData } from './types';

const sortByPosition = <T extends { position: number }>(rows: T[]) => [...rows].sort((a, b) => a.position - b.position);

const noteFor = (notes: Note[], syllabusId: string, itemId: string | null) =>
  notes.find((n) => n.syllabus_id === syllabusId && n.item_id === itemId && n.body_md.trim())?.body_md;

export function exportJson(data: TrackerData, exportedAt = new Date()): string {
  return JSON.stringify(
    {
      app: 'partu',
      version: 1,
      exported_at: exportedAt.toISOString(),
      syllabi: data.syllabi.map((s) => ({
        ...s,
        note: data.notes.find((n) => n.syllabus_id === s.id && n.item_id === null) ?? null,
        sections: sortByPosition(data.sections.filter((sec) => sec.syllabus_id === s.id)).map((sec) => ({
          ...sec,
          items: sortByPosition(data.items.filter((i) => i.section_id === sec.id)).map((i) => ({
            ...i,
            note: data.notes.find((n) => n.item_id === i.id) ?? null,
          })),
        })),
      })),
      daily_picks: data.picks,
      activity_log: data.activity,
      todos: data.todos,
    },
    null,
    2,
  );
}

const quote = (text: string, indent = '') =>
  text.trimEnd().split('\n').map((line) => `${indent}> ${line}`.trimEnd()).join('\n');

/** The same format the importer reads. Notes are block quotes, which the importer skips. */
export function exportMarkdown(data: TrackerData): string {
  return data.syllabi.map((s) => {
    const out = [`# ${s.title}`, ''];
    const meta = [s.priority && `> **Priority:** ${s.priority}`, s.goal && `> **Goal:** ${s.goal}`].filter(Boolean);
    if (meta.length) out.push(meta.join('\\\n'), '');

    for (const sec of sortByPosition(data.sections.filter((x) => x.syllabus_id === s.id))) {
      out.push(`## ${sec.title}`, '');
      let current: Kind = kindForSection(sec.title);
      for (const item of sortByPosition(data.items.filter((i) => i.section_id === sec.id))) {
        if (item.kind !== current) {
          if (out[out.length - 1] !== '') out.push('');
          out.push(`### ${KIND_LABEL[item.kind]}`, '');
          current = item.kind;
        }
        out.push(`- [${STATUS_INFO[item.status].mark}] ${item.text}`);
        const note = noteFor(data.notes, s.id, item.id);
        if (note) out.push('', quote(note, '  '), '');
      }
      if (out[out.length - 1] !== '') out.push('');
    }

    const note = noteFor(data.notes, s.id, null);
    if (note) out.push('## Syllabus notes', '', quote(note), '');
    return out.join('\n');
  }).join('\n');
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

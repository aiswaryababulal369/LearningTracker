import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page } from '../components/Layout';
import { RoadmapPrompt } from '../components/RoadmapPrompt';
import { SyllabusList } from '../components/SyllabusList';
import { parseSyllabi } from '../lib/parser';
import { useTracker } from '../store/TrackerProvider';
import coreJava from '../seed/core-java.md?raw';

const EXAMPLE = `# Core Java

> **Priority:** Critical

## 1. Java Fundamentals

### Topics to Learn

- [ ] JDK, JRE and JVM

### Practical Exercises

- [ ] Compile and run a Java program from the terminal.`;

export function New() {
  const { data, importSyllabi } = useTracker();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const result = useMemo(() => (text.trim() ? parseSyllabi(text) : null), [text]);
  const duplicates = result?.syllabi.filter((s) => data.syllabi.some((d) => d.title === s.title)) ?? [];
  const canImport = result && result.errors.length === 0 && !busy;

  const submit = async () => {
    if (!canImport) return;
    setBusy(true);
    setError(null);
    try {
      const ids = await importSyllabi(result.syllabi);
      if (ids.length === 1) navigate(`/syllabi/${ids[0]}`);
      else {
        setText('');
        setBusy(false);
      }
    } catch {
      setError('The import did not finish. Check your connection, then look at your syllabi below before you try again.');
      setBusy(false);
    }
  };

  return (
    <Page>
      <h1 className="mb-5 text-3xl font-medium tracking-tight">New syllabus</h1>
      <RoadmapPrompt />

      <h2 className="mt-10 mb-1 text-xl font-medium tracking-tight">Paste your syllabus</h2>
      <p className="mb-4 text-sm text-muted">
        Paste the AI's answer here, or your own markdown. <code>#</code> is the title, <code>##</code> a section, and each <code>- [ ]</code> line an item.
        The marks <code>[~]</code>, <code>[P]</code>, <code>[x]</code> and <code>[R]</code> set a status.{' '}
        <button className="link" onClick={() => setText(coreJava)}>Use the Core Java sample</button>
      </p>
      <textarea
        aria-label="Syllabus markdown"
        className="field h-80 font-mono"
        placeholder={EXAMPLE}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      {result && (
        <div className="card mt-4 space-y-3 text-sm" aria-live="polite">
          {result.errors.map((e) => <p key={e} className="text-danger">{e}</p>)}
          {result.warnings.map((w) => <p key={w} className="text-muted">{w}</p>)}
          {duplicates.map((s) => (
            <p key={s.title} className="text-muted">You already have a syllabus called "{s.title}". This adds a second one.</p>
          ))}
          {result.syllabi.filter((s) => s.sections.length > 0).map((s, n) => (
            <div key={n}>
              <p className="font-semibold">
                {s.title}: {s.sections.reduce((sum, x) => sum + x.items.length, 0)} items in {s.sections.length} {s.sections.length === 1 ? 'section' : 'sections'}
              </p>
              <ul className="mt-1 text-muted">
                {s.sections.map((sec, i) => <li key={i}>{sec.title} ({sec.items.length})</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button className="btn btn-primary mt-4" disabled={!canImport} onClick={submit}>
        {busy ? 'Adding…' : 'Add syllabus'}
      </button>

      {data.syllabi.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-medium">Your syllabi</h2>
          <SyllabusList />
        </section>
      )}
    </Page>
  );
}

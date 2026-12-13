import { useState } from 'react';
import { LEVELS, roadmapPrompt, type Level } from '../lib/roadmapPrompt';
import { CopyText } from './CopyText';

/** A ready-made prompt that gets a syllabus for any subject out of an AI chat. */
export function RoadmapPrompt() {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState<Level>('Beginner');

  return (
    <section className="card">
      <h2 className="text-xl font-medium tracking-tight">Get a roadmap from an AI</h2>
      <p className="mt-1 text-sm text-muted">Say what you want to learn, copy the prompt into ChatGPT, Claude or Gemini, and paste the answer below.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <label className="grid gap-1.5 text-sm">
          <span>I want to learn</span>
          <input className="field" placeholder="Spring Boot, guitar, Spanish…" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span>My level</span>
          <select className="field" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      </div>
      <CopyText text={roadmapPrompt(subject, level)} name="prompt" />
    </section>
  );
}

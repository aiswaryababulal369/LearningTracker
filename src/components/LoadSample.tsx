import { useState } from 'react';
import { Link } from 'react-router-dom';
import { parseSyllabi } from '../lib/parser';
import coreJava from '../seed/core-java.md?raw';
import { useTracker } from '../store/TrackerProvider';

/** Adds the bundled Core Java syllabus (src/seed/core-java.md) to the signed-in account. */
export function LoadSample() {
  const { importSyllabi } = useTracker();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  return (
    <button
      className="btn"
      disabled={state === 'busy'}
      onClick={async () => {
        setState('busy');
        try {
          await importSyllabi(parseSyllabi(coreJava).syllabi);
          setState('idle');
        } catch {
          setState('failed');
        }
      }}
    >
      {state === 'busy' ? 'Adding…' : state === 'failed' ? 'Could not add it. Try again' : 'Load the Core Java sample'}
    </button>
  );
}

export function NoSyllabi() {
  return (
    <div className="card space-y-4 py-10 text-center">
      <p className="text-muted">Add a syllabus and the app picks one topic from it every day.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link className="btn btn-primary" to="/new">Add a syllabus</Link>
        <LoadSample />
      </div>
    </div>
  );
}

import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { isConfigured, supabase } from './lib/supabase';
import { Login } from './pages/Login';
import { New } from './pages/New';
import { Notes } from './pages/Notes';
import { Profile } from './pages/Profile';
import { Setup } from './pages/Setup';
import { SyllabusDetail } from './pages/SyllabusDetail';
import { Today } from './pages/Today';
import { TrackerProvider } from './store/TrackerProvider';

export default function App() {
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    if (!isConfigured) return;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!isConfigured) return <Setup />;
  if (session === undefined) return null;
  if (!session) return <Login />;

  return (
    <TrackerProvider key={session.user.id} userId={session.user.id}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Today />} />
          <Route path="new" element={<New />} />
          <Route path="syllabi/:id" element={<SyllabusDetail />} />
          <Route path="notes" element={<Notes />} />
          <Route path="profile" element={<Profile email={session.user.email ?? ''} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </TrackerProvider>
  );
}

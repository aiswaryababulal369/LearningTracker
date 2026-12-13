import { useState, type FormEvent } from 'react';
import { Partu } from '../components/Partu';
import { supabase } from '../lib/supabase';

type Mode = 'signin' | 'signup' | 'link';
const TITLE = { signin: 'Sign in', signup: 'Create your account', link: 'Email me a sign-in link' };

export function Login() {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const emailRedirectTo = window.location.origin;
    const { data, error } =
      mode === 'signin' ? await supabase.auth.signInWithPassword({ email, password })
      : mode === 'signup' ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo } })
      : await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo, shouldCreateUser: false } });
    setBusy(false);
    if (error) setMessage({ text: error.message, isError: true });
    else if (!data.session) setMessage({ text: `Check ${email} for a link to finish.`, isError: false });
  };

  const go = (next: Mode) => { setMode(next); setMessage(null); };

  return (
    <main className="glow min-h-dvh">
      <div className="mx-auto grid min-h-dvh max-w-sm content-center p-5">
      <Partu className="mx-auto w-36" />
      <p className="mb-5 text-center text-3xl font-medium tracking-tight">Partu</p>
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-xl font-semibold">{TITLE[mode]}</h1>
        <label className="block space-y-1 text-sm">
          <span>Email</span>
          <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== 'link' && (
          <label className="block space-y-1 text-sm">
            <span>Password</span>
            <input
              className="field" type="password" required minLength={mode === 'signup' ? 8 : undefined}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? 'One moment…' : mode === 'link' ? 'Send the link' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
        {message && <p role="alert" className={`text-sm ${message.isError ? 'text-danger' : ''}`}>{message.text}</p>}
      </form>
      <div className="mt-4 flex justify-between text-sm">
        {mode === 'signin' ? (
          <>
            <button className="link min-h-11" onClick={() => go('signup')}>Create an account</button>
            <button className="link min-h-11" onClick={() => go('link')}>Forgot your password?</button>
          </>
        ) : (
          <button className="link min-h-11" onClick={() => go('signin')}>Back to sign in</button>
        )}
      </div>
      </div>
    </main>
  );
}

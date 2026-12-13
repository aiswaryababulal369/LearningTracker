export function Setup() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Connect your Supabase project</h1>
      <p>The app needs two values before it can start:</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Copy <code>.env.example</code> to <code>.env.local</code>.</li>
        <li>Fill in <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</li>
        <li>Restart <code>npm run dev</code>, or redeploy if this is the live site.</li>
      </ol>
      <p className="text-sm text-muted">README.md shows where to find both values.</p>
    </main>
  );
}

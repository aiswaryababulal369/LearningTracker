import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

// With no keys the app shows setup instructions instead, and this client is never called.
export const supabase = createClient(url || 'http://localhost', key || 'missing');

import { createClient } from '@supabase/supabase-js';
import { createDemoClient } from './demoSupabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Without Supabase keys the app runs in demo mode: accounts and data are stored
// in this browser only (see demoSupabase.js). Add the keys to .env to use Supabase.
export const isDemoMode = !isSupabaseConfigured;

if (isDemoMode) {
  console.info(
    '[ForgeX] Supabase keys not found, running in demo mode (data is stored in this browser only). ' +
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to use Supabase.'
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createDemoClient();

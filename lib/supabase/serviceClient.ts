import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || 'https://placeholder.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSJ9.placeholder';

export const isSupabaseServiceRoleConfigured = Boolean(supabaseServiceKey);

let client: any;
try {
  client = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey, {
    auth: {
      persistSession: false,
    },
  });
} catch (e) {
  console.warn('[supabaseService] Failed to initialize client, creating proxy stub for build safety.');
  client = new Proxy({}, {
    get: () => {
      return () => {
        throw new Error('Supabase service client not initialized. Check your environment variables.');
      };
    }
  });
}

export const supabaseService = client;

export function appendSupabaseServiceKeyHint(message: string): string {
  const m = message || '';
  if (!/invalid api key|jwt|malformed|not valid/i.test(m)) return m;
  return `${m} — Fix: Set SUPABASE_SERVICE_KEY in environment variables.`;
}


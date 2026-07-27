/**
 * client.ts — Supabase browser client
 *
 * Returns null when env vars are missing (static generation / anonymous mode).
 * All callers must handle the null case.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const hasSupabase = !!(supabaseUrl && supabaseAnonKey)

// eslint-disable-next-line @typescript-eslint/no-var-requires
export const supabase = hasSupabase
  ? require('@supabase/supabase-js').createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

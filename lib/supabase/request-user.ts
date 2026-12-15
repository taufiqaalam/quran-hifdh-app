import { createClient } from '@supabase/supabase-js'
import type { NextRequest } from 'next/server'

export async function requestUser(req: NextRequest): Promise<string | null> {
  const token = req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1]
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!token || !url || !key || token.length > 8192) return null
  try {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await client.auth.getUser(token)
    return error ? null : data.user?.id ?? null
  } catch {
    return null
  }
}

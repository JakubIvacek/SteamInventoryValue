import { getSupabase } from './supabase.js'

export interface CacheHit<T> {
  value: T
  fresh: boolean
  createdAt: string
  expiresAt: string
}

/** Reads a row that is still within its stale window. Any DB error counts as a miss. */
export async function cacheGet<T>(key: string): Promise<CacheHit<T> | null> {
  const db = getSupabase()
  if (!db) return null
  try {
    const nowIso = new Date().toISOString()
    const { data, error } = await db
      .from('api_cache')
      .select('value, expires_at, created_at')
      .eq('key', key)
      .gt('stale_until', nowIso)
      .maybeSingle()
    if (error || !data) {
      if (error) console.error('cache read failed', key, error.message)
      return null
    }
    return {
      value: data.value as T,
      fresh: Date.parse(data.expires_at as string) > Date.now(),
      createdAt: data.created_at as string,
      expiresAt: data.expires_at as string,
    }
  } catch (e) {
    console.error('cache read threw', key, e instanceof Error ? e.message : e)
    return null
  }
}

export interface CacheWriteOptions {
  freshSec: number
  staleSec: number // total retention from now; use freshSec for "no stale retention"
  maxBytes?: number // skip the write if the serialized value is larger
}

/** Returns true when written. Errors and oversize values skip the write silently (logged). */
export async function cacheSet(key: string, value: unknown, opts: CacheWriteOptions): Promise<boolean> {
  const db = getSupabase()
  if (!db) return false
  try {
    const bytes = Buffer.byteLength(JSON.stringify(value))
    if (opts.maxBytes !== undefined && bytes > opts.maxBytes) return false
    const now = Date.now()
    const { error } = await db.from('api_cache').upsert(
      {
        key,
        value,
        bytes,
        created_at: new Date(now).toISOString(),
        expires_at: new Date(now + opts.freshSec * 1000).toISOString(),
        stale_until: new Date(now + Math.max(opts.staleSec, opts.freshSec) * 1000).toISOString(),
      },
      { onConflict: 'key' },
    )
    if (error) {
      console.error('cache write failed', key, error.message)
      return false
    }
    return true
  } catch (e) {
    console.error('cache write threw', key, e instanceof Error ? e.message : e)
    return false
  }
}

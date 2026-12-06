import { getSupabase } from './supabase.js'

// Fixed-window in-memory limiter used only when Supabase is unreachable (per serverless instance).
const memory = new Map<string, { hits: number; expiresAt: number }>()
let lastPrune = 0

export function memHit(key: string, windowS: number, max: number, now = Date.now()): boolean {
  const windowStart = Math.floor(now / 1000 / windowS)
  if (now - lastPrune > 60_000) {
    lastPrune = now
    for (const [k, v] of memory) if (v.expiresAt <= now) memory.delete(k)
  }
  const mk = `${key}@${windowStart}`
  const entry = memory.get(mk) ?? { hits: 0, expiresAt: (windowStart + 1) * windowS * 1000 }
  entry.hits += 1
  memory.set(mk, entry)
  return entry.hits <= max
}

/**
 * Returns true when the hit is allowed. Postgres `rl_hit` is authoritative; on any DB error it falls back to the
 * in-memory limiter with `memoryMax` (defaults to `max`; the global Steam budget passes a lower per-instance value).
 */
export async function rlHit(key: string, windowS: number, max: number, memoryMax = max): Promise<boolean> {
  const db = getSupabase()
  if (db) {
    try {
      const { data, error } = await db.rpc('rl_hit', { p_key: key, p_window_s: windowS, p_max: max })
      if (!error && typeof data === 'boolean') return data
      if (error) console.error('rl_hit failed, using in-memory limiter:', error.message)
    } catch (e) {
      console.error('rl_hit threw, using in-memory limiter:', e instanceof Error ? e.message : e)
    }
  }
  return memHit(key, windowS, memoryMax)
}

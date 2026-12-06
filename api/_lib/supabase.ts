import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getEnv } from './env.js'

export const SUPABASE_TIMEOUT_MS = 3000

const BREAKER_MS = 30_000

let client: SupabaseClient | null | undefined
// After one timeout, further calls fail fast for a while, so a hung DB costs one 3 s wait per request, not one per query.
let downUntil = 0

/** Service-role client with a 3 s timeout on every request, or null when not configured (callers fail open). */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client
  try {
    const env = getEnv()
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      console.error('supabase: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set; running without DB')
      client = null
      return client
    }
    client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      // postgrest-js retries GETs with 1/2/4 s backoff; with the 3 s timeout that turns a hung DB into ~90 s. One try only.
      db: { retry: false },
      global: {
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(SUPABASE_TIMEOUT_MS)
          const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout
          if (Date.now() < downUntil) return Promise.reject(new Error('supabase: circuit open after a timeout'))
          return fetch(input, { ...init, signal }).catch((e: unknown) => {
            if (e instanceof Error && e.name === 'TimeoutError') downUntil = Date.now() + BREAKER_MS
            throw e
          })
        },
      },
    })
  } catch (e) {
    console.error('supabase: client init failed', e instanceof Error ? e.message : e)
    client = null
  }
  return client
}

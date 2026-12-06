// Env is read lazily (never at import time) so a missing variable yields a clean 500 instead of a crash on cold start.

export class EnvError extends Error {}

export interface Env {
  steamApiKey: string
  ipHashSalt: string
  supabaseUrl: string | null
  supabaseServiceRoleKey: string | null
  /** Both set = fetch inventory pages via the Supabase `steam-inventory` edge function (plan D4). */
  steamProxy: { url: string; secret: string } | null
}

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const missing: string[] = []
  const steamApiKey = source.STEAM_API_KEY?.trim() ?? ''
  const ipHashSalt = source.IP_HASH_SALT?.trim() ?? ''
  if (!steamApiKey) missing.push('STEAM_API_KEY')
  if (!ipHashSalt) missing.push('IP_HASH_SALT')
  if (missing.length > 0) throw new EnvError(`Missing required env: ${missing.join(', ')}`)
  const proxyUrl = source.STEAM_PROXY_URL?.trim() || null
  const proxySecret = source.STEAM_PROXY_SECRET?.trim() || null
  // Supabase is optional on purpose: the plan makes every Supabase dependency fail-open.
  return {
    steamApiKey,
    ipHashSalt,
    supabaseUrl: source.SUPABASE_URL?.trim() || null,
    supabaseServiceRoleKey: source.SUPABASE_SERVICE_ROLE_KEY?.trim() || null,
    steamProxy: proxyUrl && proxySecret ? { url: proxyUrl, secret: proxySecret } : null,
  }
}

let cached: Env | null = null

export function getEnv(): Env {
  cached ??= readEnv()
  return cached
}

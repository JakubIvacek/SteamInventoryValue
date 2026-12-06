import type { SteamProfile } from '../../shared/apiTypes.js'
import { cacheGet, cacheSet } from './cache.js'
import { getEnv } from './env.js'
import { SteamError } from './steamError.js'

const WEB_API = 'https://api.steampowered.com'
const TIMEOUT_MS = 8000
const PROFILE_TTL_SEC = 24 * 3600
const PROFILE_STALE_SEC = 7 * 24 * 3600 // kept past the 24 h fresh window as a fallback when the Web API is down
const VANITY_TTL_SEC = 7 * 24 * 3600
const MAX_TEXT = 200

async function steamGet(path: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(path, WEB_API)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('key', getEnv().steamApiKey)
  let res: Response
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'application/json' } })
  } catch {
    throw new SteamError('STEAM_UNAVAILABLE', 'Steam Web API request failed') // never include the URL (it has the key)
  }
  if (res.status === 429) throw new SteamError('STEAM_RATE_LIMITED', 'Steam Web API rate limited')
  if (!res.ok) throw new SteamError('STEAM_UNAVAILABLE', `Steam Web API HTTP ${res.status}`)
  try {
    return await res.json()
  } catch {
    throw new SteamError('STEAM_UNAVAILABLE', 'Steam Web API returned invalid JSON')
  }
}

/** vanity -> steamid64, or null when no such vanity URL. Successful resolutions are cached 7 d. */
export async function resolveVanity(vanity: string): Promise<string | null> {
  const key = `vanity:${vanity.toLowerCase()}`
  const hit = await cacheGet<string>(key)
  if (hit?.fresh && typeof hit.value === 'string') return hit.value

  const data = (await steamGet('/ISteamUser/ResolveVanityURL/v1/', { vanityurl: vanity })) as {
    response?: { success?: number; steamid?: string }
  }
  const r = data.response
  if (r?.success === 1 && typeof r.steamid === 'string' && /^\d{17}$/.test(r.steamid)) {
    await cacheSet(key, r.steamid, { freshSec: VANITY_TTL_SEC, staleSec: VANITY_TTL_SEC })
    return r.steamid
  }
  if (r?.success === 42) return null
  throw new SteamError('STEAM_UNAVAILABLE', 'Unexpected ResolveVanityURL response')
}

export interface ProfileLookup {
  profile: SteamProfile
  isPublic: boolean
}

function clip(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, MAX_TEXT) : ''
}

function safeHttpsUrl(value: unknown, allowedHost: RegExp): string {
  if (typeof value !== 'string') return ''
  try {
    const u = new URL(value)
    return u.protocol === 'https:' && allowedHost.test(u.hostname) ? u.toString() : ''
  } catch {
    return ''
  }
}

/**
 * GetPlayerSummaries, with a 24 h cache of PUBLIC profiles only (name/avatar). A non-public profile is never
 * cached, so a user who just made their profile public recovers on the next click. null = no such profile.
 */
export async function getProfile(steamid: string): Promise<ProfileLookup | null> {
  const key = `profile:${steamid}`
  const hit = await cacheGet<SteamProfile>(key)
  if (hit?.fresh && hit.value && typeof hit.value.steamid === 'string') return { profile: hit.value, isPublic: true }

  const staleProfile = hit?.value && typeof hit.value.steamid === 'string' ? hit.value : null
  let data: { response?: { players?: Array<Record<string, unknown>> } }
  try {
    data = (await steamGet('/ISteamUser/GetPlayerSummaries/v2/', { steamids: steamid })) as typeof data
  } catch (e) {
    // Web API down / rate limited: a previously seen PUBLIC profile row still lets a cached inventory be served.
    if (e instanceof SteamError && staleProfile) return { profile: staleProfile, isPublic: true }
    throw e
  }
  const player = data.response?.players?.[0]
  if (!player) return null

  const profile: SteamProfile = {
    steamid,
    personaName: clip(player.personaname) || steamid,
    avatarUrl: safeHttpsUrl(player.avatarfull, /(^|\.)steamstatic\.com$|(^|\.)akamaihd\.net$/i),
    profileUrl: `https://steamcommunity.com/profiles/${steamid}`,
  }
  const isPublic = player.communityvisibilitystate === 3
  if (isPublic) await cacheSet(key, profile, { freshSec: PROFILE_TTL_SEC, staleSec: PROFILE_STALE_SEC })
  return { profile, isPublic }
}

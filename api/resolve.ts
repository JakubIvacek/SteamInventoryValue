import type { ResolveResponse } from '../shared/apiTypes.js'
import { parseProfileInput } from '../shared/steamid.js'
import { EnvError, getEnv } from './_lib/env.js'
import { CACHE_RESOLVE, canonicalParams, clientIp, errorResponse, hashIp, json } from './_lib/http.js'
import { rlHit } from './_lib/rateLimit.js'
import { SteamError } from './_lib/steamError.js'
import { getProfile, resolveVanity } from './_lib/steamWebApi.js'

const MAX_INPUT = 200

async function handle(request: Request): Promise<Response> {
  const params = canonicalParams(new URL(request.url), ['input'])
  const raw = params?.input
  // canonicalParams rejects surrounding whitespace, so the client must send the trimmed value.
  if (raw === undefined || raw === '' || raw.length > MAX_INPUT) {
    return errorResponse('INVALID_INPUT', 'Expected a single `input` parameter (max 200 characters).')
  }
  // Server re-parses; never trusts the client parse.
  const parsed = parseProfileInput(raw)
  if (!parsed) return errorResponse('INVALID_INPUT', 'Enter a Steam profile URL, vanity name or SteamID64.')

  const env = getEnv()
  const ip = hashIp(clientIp(request), env.ipHashSalt)
  if (!(await rlHit(`ip:${ip}:res`, 60, 30))) return errorResponse('RATE_LIMITED', 'Too many requests. Slow down.', 30)

  const steamid = parsed.kind === 'steamid' ? parsed.steamid : await resolveVanity(parsed.vanity)
  if (!steamid) return errorResponse('PROFILE_NOT_FOUND', 'No Steam profile with this name.')

  const lookup = await getProfile(steamid)
  if (!lookup) return errorResponse('PROFILE_NOT_FOUND', 'No Steam profile with this id.')

  const body: ResolveResponse = { profile: lookup.profile }
  return json(body, 200, CACHE_RESOLVE)
}

export async function GET(request: Request): Promise<Response> {
  try {
    return await handle(request)
  } catch (e) {
    if (e instanceof SteamError) {
      if (e.code === 'STEAM_RATE_LIMITED') return errorResponse('STEAM_RATE_LIMITED', 'Steam is rate limiting requests.', 60)
      return errorResponse('STEAM_UNAVAILABLE', 'Steam is unavailable right now.')
    }
    if (e instanceof EnvError) console.error('config error:', e.message)
    else console.error('resolve handler failed:', e instanceof Error ? (e.stack ?? e.message) : e)
    return errorResponse('INTERNAL', 'Something went wrong on our side.')
  }
}

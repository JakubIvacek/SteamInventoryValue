import type {
  InventoryCacheValue,
  InventoryResponse,
  PartialReason,
  SteamProfile,
  TruncatedReason,
} from '../shared/apiTypes.js'
import { ALLOWED_APPIDS, getGame } from '../shared/games.js'
import { isSteamId64 } from '../shared/steamid.js'
import { cacheGet, cacheSet } from './_lib/cache.js'
import { EnvError, getEnv } from './_lib/env.js'
import {
  CACHE_DEGRADED,
  CACHE_OK,
  canonicalParams,
  clientIp,
  errorResponse,
  hashIp,
  json,
  parseCanonicalInt,
} from './_lib/http.js'
import { fetchFx, fetchPriceIndex, fetchPriceMeta } from './_lib/prices.js'
import { applyPayloadValve, buildItems, computeTotals, sortItems } from './_lib/pricing.js'
import { rlHit } from './_lib/rateLimit.js'
import { SteamError } from './_lib/steamError.js'
import { fetchInventoryGroups, MAX_RESPONSE_BYTES } from './_lib/steamInventory.js'
import { getProfile } from './_lib/steamWebApi.js'

const COOLDOWN_KEY = 'steam:cooldown'
const COOLDOWN_SEC = 60
const CACHE_FRESH_SEC = 10 * 60
const CACHE_STALE_SEC = 6 * 3600
const PARTIAL_FRESH_SEC = 2 * 60
const MAX_CACHE_BYTES = 500 * 1024

// In-memory mirror of the cooldown for when the DB is unreachable (per instance).
let memCooldownUntil = 0

async function cooldownRemainingSec(): Promise<number> {
  const memLeft = Math.ceil((memCooldownUntil - Date.now()) / 1000)
  const hit = await cacheGet<{ until: number }>(COOLDOWN_KEY)
  const dbLeft = hit?.fresh ? Math.ceil((Date.parse(hit.expiresAt) - Date.now()) / 1000) : 0
  return Math.max(memLeft, dbLeft, 0)
}

async function startCooldown(): Promise<void> {
  memCooldownUntil = Date.now() + COOLDOWN_SEC * 1000
  await cacheSet(COOLDOWN_KEY, { until: memCooldownUntil }, { freshSec: COOLDOWN_SEC, staleSec: COOLDOWN_SEC })
}

function steamErrorResponse(e: SteamError): Response {
  switch (e.code) {
    case 'INVENTORY_PRIVATE':
      return errorResponse('INVENTORY_PRIVATE', 'This inventory is private.')
    case 'STEAM_RATE_LIMITED':
      return errorResponse('STEAM_RATE_LIMITED', 'Steam is rate limiting requests. Try again in a minute.', e.retryAfterSec ?? 60)
    case 'BUSY':
      return errorResponse('BUSY', 'High traffic. Try again in a minute.', e.retryAfterSec ?? 60)
    default:
      return errorResponse('STEAM_UNAVAILABLE', 'Steam is unavailable right now.')
  }
}

function secondsLeftInWindow(windowS: number, now = Date.now()): number {
  return Math.max(1, Math.ceil(windowS - ((now / 1000) % windowS)))
}

async function handle(request: Request): Promise<Response> {
  const startedAt = Date.now()

  // 1. Canonicalise + validate (before any env/DB/outbound work).
  const params = canonicalParams(new URL(request.url), ['steamid', 'appid'])
  if (!params || params.steamid === undefined || params.appid === undefined) {
    return errorResponse('INVALID_INPUT', 'Expected exactly steamid and appid.')
  }
  const { steamid } = params
  if (!isSteamId64(steamid)) return errorResponse('INVALID_INPUT', 'steamid must be a 17-digit SteamID64.')
  const appid = parseCanonicalInt(params.appid)
  if (appid === null) return errorResponse('INVALID_INPUT', 'appid must be a plain positive integer.')
  const game = getGame(appid)
  if (!game || !ALLOWED_APPIDS.has(appid)) return errorResponse('INVALID_APPID', 'This game is not supported.')

  const env = getEnv()

  // 2. Per-IP limits.
  const ip = hashIp(clientIp(request), env.ipHashSalt)
  const okMinute = await rlHit(`ip:${ip}:inv`, 60, 10)
  const okHour = okMinute && (await rlHit(`ip:${ip}:inv:h`, 3600, 60))
  if (!okMinute || !okHour) {
    // Windows are epoch-aligned fixed windows (see rl_hit), so the wait is the time left in the one that tripped.
    return errorResponse('RATE_LIMITED', 'Too many requests. Slow down.', secondsLeftInWindow(okMinute ? 3600 : 60))
  }

  // 3-4. Profile + visibility, live for non-public (never cached), also on the fresh-cache path.
  const lookup = await getProfile(steamid)
  if (!lookup) return errorResponse('PROFILE_NOT_FOUND', 'No Steam profile with this id.')
  if (!lookup.isPublic) return errorResponse('PROFILE_PRIVATE', 'This Steam profile is not public.')
  const profile: SteamProfile = lookup.profile

  const cacheKey = `inv:${steamid}:${appid}`
  const cached = await cacheGet<InventoryCacheValue>(cacheKey)
  const cachedValue = cached?.value?.v === 1 && Array.isArray(cached.value.groups) ? cached.value : null

  let groups: InventoryCacheValue['groups']
  let partial: PartialReason
  let fetchedAt: string
  let fromCache = false
  let staleInventory = false

  if (cached && cachedValue && cached.fresh) {
    groups = cachedValue.groups
    partial = cachedValue.partial
    fetchedAt = cached.createdAt
    fromCache = true
  } else {
    // Stale fallback used when Steam cannot serve us right now.
    const serveStale = (): { groups: typeof groups; partial: PartialReason; fetchedAt: string } | null =>
      cached && cachedValue ? { groups: cachedValue.groups, partial: cachedValue.partial, fetchedAt: cached.createdAt } : null

    let fetched: Awaited<ReturnType<typeof fetchInventoryGroups>> | null = null
    let failure: SteamError | null = null
    const cooldownLeft = await cooldownRemainingSec()
    if (cooldownLeft > 0) {
      failure = new SteamError('BUSY', 'Steam cooldown active', cooldownLeft)
    } else {
      try {
        fetched = await fetchInventoryGroups(steamid, game, {
          startedAt,
          takeBudget: () => rlHit('steam:inventory', 60, 6, 3),
          onRateLimited: startCooldown,
          proxy: env.steamProxy ?? undefined,
        })
      } catch (e) {
        if (!(e instanceof SteamError)) throw e
        failure = e
      }
    }

    if (fetched) {
      groups = fetched.groups
      partial = fetched.partial
      fetchedAt = new Date().toISOString()
      const isShortLived = partial === 'deadline' || partial === 'budget'
      const value: InventoryCacheValue = { v: 1, partial, groups }
      await cacheSet(cacheKey, value, {
        freshSec: isShortLived ? PARTIAL_FRESH_SEC : CACHE_FRESH_SEC,
        staleSec: isShortLived ? PARTIAL_FRESH_SEC : CACHE_STALE_SEC,
        maxBytes: MAX_CACHE_BYTES,
      })
    } else {
      const stale = failure && failure.code !== 'INVENTORY_PRIVATE' ? serveStale() : null
      if (!stale || !failure) return steamErrorResponse(failure ?? new SteamError('STEAM_UNAVAILABLE', 'unknown'))
      groups = stale.groups
      partial = stale.partial
      fetchedAt = stale.fetchedAt
      staleInventory = true
    }
  }

  // 8. Price join (fresh on every request) + totals.
  const priceIndex = await fetchPriceIndex(appid, [...new Set(groups.map((g) => g.n).filter(Boolean))])
  const [priceMeta, fx] = await Promise.all([fetchPriceMeta(appid, priceIndex), fetchFx()])
  const items = sortItems(buildItems(groups, priceIndex ?? new Map(), appid, Date.now()))
  const totals = computeTotals(items) // before the payload valve, so totals stay complete

  let truncated: TruncatedReason = partial
  const base: InventoryResponse = {
    profile,
    appid,
    items: [],
    totals,
    truncated,
    prices: priceMeta,
    fx,
    fetchedAt,
    fromCache,
    staleInventory,
  }

  // 9. Payload safety valve.
  const valve = applyPayloadValve(items, Buffer.byteLength(JSON.stringify(base)) + 1024, MAX_RESPONSE_BYTES)
  if (valve.truncated) truncated = 'payload'
  const body: InventoryResponse = { ...base, items: valve.items, truncated }

  // 10. Headers.
  // Also short-lived when prices are unavailable, so a DB blip is not pinned in the CDN for 5 minutes.
  const cacheControl = staleInventory || truncated || priceMeta.source === null ? CACHE_DEGRADED : CACHE_OK
  return json(body, 200, cacheControl)
}

export async function GET(request: Request): Promise<Response> {
  try {
    return await handle(request)
  } catch (e) {
    if (e instanceof SteamError) return steamErrorResponse(e) // e.g. Steam Web API failure during the profile lookup
    if (e instanceof EnvError) console.error('config error:', e.message)
    else console.error('inventory handler failed:', e instanceof Error ? e.stack ?? e.message : e)
    return errorResponse('INTERNAL', 'Something went wrong on our side.')
  }
}


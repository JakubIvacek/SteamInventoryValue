import type { CompactGroup, PartialReason } from '../../shared/apiTypes.js'
import type { GameConfig } from '../../shared/games.js'
import { SteamError } from './steamError.js'

export const PAGE_COUNT = 2000
export const MAX_PAGES = 5
export const PAGE_TIMEOUT_MS = 10_000
export const INTER_PAGE_DELAY_MS = 1500
export const DEADLINE_MS = 45_000
export const MAX_RESPONSE_BYTES = 4_000_000

const MAX_TEXT = 200
const NAME_COLOR_RE = /^[0-9a-fA-F]{6}$/
const ICON_RE = /^[A-Za-z0-9_-]+$/
/** heldUntil sentinel when only `market_marketable_restriction > 0` is known (no concrete date). */
export const HELD_FAR_FUTURE = '9999-12-31T00:00:00.000Z'

interface RawAsset {
  classid?: string
  instanceid?: string
  amount?: string | number
}

interface RawDescription {
  classid?: string
  instanceid?: string
  market_hash_name?: string
  name?: string
  type?: string
  icon_url?: string
  name_color?: string
  marketable?: number | boolean
  tradable?: number | boolean
  market_marketable_restriction?: number | string
  cache_expiration?: string
  owner_descriptions?: unknown
}

interface RawPage {
  success?: number | boolean
  assets?: RawAsset[]
  descriptions?: RawDescription[]
  more_items?: number | boolean
  last_assetid?: string
  total_inventory_count?: number
}

const clip = (v: unknown): string => (typeof v === 'string' ? v.slice(0, MAX_TEXT) : '')
const truthy = (v: unknown): boolean => v === 1 || v === true || v === '1'

/**
 * §6.2 on-hold detector, evaluated ONCE at fetch time and stored as `heldUntil` so the fresh-fetch and cache-hit
 * paths agree. Shipped rule: `market_marketable_restriction > 0` -> far-future sentinel (the "price row exists"
 * half of the rule is applied later, in buildItems).
 *
 * TODO(on-hold, unverified): also derive a concrete date from a future `cache_expiration` and from an
 * `owner_descriptions` "Tradable/Marketable After" entry. Both need verification against a real trade-held CS2
 * inventory (Phase 3 acceptance); none was available, so they are intentionally not guessed here.
 */
export function detectHeldUntil(desc: RawDescription): string | null {
  const restriction = Number(desc.market_marketable_restriction ?? 0)
  if (Number.isFinite(restriction) && restriction > 0) return HELD_FAR_FUTURE
  return null
}

/** Groups assets by classid+instanceid, joins descriptions and sanitises Steam text (§6.4). */
export function groupAssets(assets: RawAsset[], descriptions: RawDescription[]): CompactGroup[] {
  const descByKey = new Map<string, RawDescription>()
  for (const d of descriptions) {
    if (d.classid === undefined) continue
    descByKey.set(`${d.classid}_${d.instanceid ?? '0'}`, d)
  }
  const groups = new Map<string, CompactGroup>()
  for (const a of assets) {
    if (a.classid === undefined) continue
    const key = `${a.classid}_${a.instanceid ?? '0'}`
    const amount = Math.max(1, Math.trunc(Number(a.amount ?? 1)) || 1)
    const existing = groups.get(key)
    if (existing) {
      existing.q += amount
      continue
    }
    const d = descByKey.get(key)
    if (!d) continue
    const name = clip(d.name)
    const group: CompactGroup = {
      k: key,
      n: clip(d.market_hash_name) || name,
      nm: name || clip(d.market_hash_name),
      t: clip(d.type),
      i: typeof d.icon_url === 'string' && ICON_RE.test(d.icon_url) ? d.icon_url : '',
      q: amount,
      m: truthy(d.marketable),
      tr: truthy(d.tradable),
      h: detectHeldUntil(d),
    }
    if (typeof d.name_color === 'string' && NAME_COLOR_RE.test(d.name_color)) group.c = d.name_color.toLowerCase()
    groups.set(key, group)
  }
  return [...groups.values()]
}

export interface FetchInventoryOptions {
  startedAt: number
  /** Called before EVERY page; false = global Steam budget exhausted. */
  takeBudget: () => Promise<boolean>
  /** Called when Steam answers 429, so the caller can set the global cooldown. */
  onRateLimited: () => Promise<void>
  /** Route page fetches through the Supabase `steam-inventory` edge function (plan D4). */
  proxy?: { url: string; secret: string }
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

export interface FetchedInventory {
  groups: CompactGroup[]
  partial: PartialReason
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function pageRequest(
  steamid: string,
  game: GameConfig,
  startAssetId: string | undefined,
  proxy: FetchInventoryOptions['proxy'],
): { url: string; headers: Record<string, string> } {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (proxy) {
    const qs = new URLSearchParams({ steamid, appid: String(game.appid), contextid: String(game.contextid) })
    if (startAssetId) qs.set('start_assetid', startAssetId)
    return { url: `${proxy.url}?${qs}`, headers: { ...headers, 'x-proxy-secret': proxy.secret } }
  }
  const qs = new URLSearchParams({ l: 'english', count: String(PAGE_COUNT) })
  if (startAssetId) qs.set('start_assetid', startAssetId)
  return {
    url: `https://steamcommunity.com/inventory/${steamid}/${game.appid}/${game.contextid}?${qs}`,
    headers: { ...headers, 'User-Agent': 'Mozilla/5.0 (compatible; SteamInventoryValue)' },
  }
}

async function fetchPage(
  url: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
  onRateLimited: () => Promise<void>,
): Promise<RawPage> {
  let res: Response
  try {
    res = await fetchImpl(url, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS), headers })
  } catch {
    throw new SteamError('STEAM_UNAVAILABLE', 'Steam inventory request failed or timed out')
  }
  if (res.status === 403) throw new SteamError('INVENTORY_PRIVATE', 'Inventory is private')
  if (res.status === 429) {
    await onRateLimited()
    throw new SteamError('STEAM_RATE_LIMITED', 'Steam rate limited the inventory request', 60)
  }
  if (!res.ok) throw new SteamError('STEAM_UNAVAILABLE', `Steam inventory HTTP ${res.status}`)
  let body: unknown
  try {
    body = await res.json()
  } catch {
    throw new SteamError('STEAM_UNAVAILABLE', 'Steam inventory returned invalid JSON')
  }
  // Steam answers a literal `null` for some empty inventories.
  if (body === null) return { success: 1, assets: [] }
  if (typeof body !== 'object') throw new SteamError('STEAM_UNAVAILABLE', 'Unexpected Steam inventory body')
  const page = body as RawPage
  if (!truthy(page.success)) throw new SteamError('STEAM_UNAVAILABLE', 'Steam inventory success != 1')
  return page
}

/** Paginated fetch (§7 steps 5-7). Throws SteamError when nothing usable could be fetched. */
export async function fetchInventoryGroups(
  steamid: string,
  game: GameConfig,
  opts: FetchInventoryOptions,
): Promise<FetchedInventory> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const sleep = opts.sleep ?? defaultSleep
  const now = opts.now ?? Date.now
  const assets: RawAsset[] = []
  const descriptions: RawDescription[] = []
  let startAssetId: string | undefined
  let pages = 0
  let partial: PartialReason = false

  for (;;) {
    if (pages > 0) {
      if (now() - opts.startedAt + INTER_PAGE_DELAY_MS + PAGE_TIMEOUT_MS > DEADLINE_MS) {
        partial = 'deadline'
        break
      }
    }
    if (!(await opts.takeBudget())) {
      if (pages === 0) throw new SteamError('BUSY', 'Steam request budget exhausted', 60)
      partial = 'budget'
      break
    }
    const { url, headers } = pageRequest(steamid, game, startAssetId, opts.proxy)

    let page: RawPage
    try {
      page = await fetchPage(url, headers, fetchImpl, opts.onRateLimited)
    } catch (e) {
      // Errors after at least one good page keep what we have as a partial result.
      if (pages > 0 && e instanceof SteamError && e.code !== 'INVENTORY_PRIVATE') {
        partial = e.code === 'STEAM_RATE_LIMITED' ? 'budget' : 'deadline'
        break
      }
      throw e
    }
    pages++
    if (page.assets) assets.push(...page.assets)
    if (page.descriptions) descriptions.push(...page.descriptions)

    if (!truthy(page.more_items) || !page.last_assetid) break
    if (pages >= MAX_PAGES) {
      partial = 'max_pages'
      break
    }
    startAssetId = page.last_assetid
    await sleep(INTER_PAGE_DELAY_MS)
  }

  return { groups: groupAssets(assets, descriptions), partial }
}

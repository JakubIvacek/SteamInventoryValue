// Request/response contracts shared by api/ and src/. Keep dependency-free.

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_APPID'
  | 'PROFILE_NOT_FOUND'
  | 'PROFILE_PRIVATE'
  | 'INVENTORY_PRIVATE'
  | 'STEAM_RATE_LIMITED'
  | 'STEAM_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'BUSY'
  | 'INTERNAL'

export const API_ERROR_CODES: readonly ApiErrorCode[] = [
  'INVALID_INPUT',
  'INVALID_APPID',
  'PROFILE_NOT_FOUND',
  'PROFILE_PRIVATE',
  'INVENTORY_PRIVATE',
  'STEAM_RATE_LIMITED',
  'STEAM_UNAVAILABLE',
  'RATE_LIMITED',
  'BUSY',
  'INTERNAL',
]

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string; retryAfterSec?: number }
}

export interface SteamProfile {
  steamid: string
  personaName: string
  avatarUrl: string // avatarfull
  profileUrl: string
  // No visibility field: visibility is checked live inside /api/inventory and never cached.
}

// GET /api/resolve?input=<raw user input>
export interface ResolveResponse {
  profile: SteamProfile
}

export type PriceStatus = 'priced' | 'approx' | 'on_hold' | 'unknown' | 'not_marketable'

export interface InventoryItem {
  key: string // `${classid}_${instanceid}`
  marketHashName: string
  name: string
  type: string
  iconUrl: string // validated Steam icon hash; client builds the CDN URL
  nameColor?: string // validated 6-hex, no '#'
  quantity: number
  marketable: boolean
  tradable: boolean
  unitPriceCents: number | null // EUR; null = unknown or not marketable
  priceStatus: PriceStatus
}

export interface InventoryTotals {
  valueCents: number // EUR, sum of unitPriceCents*quantity over priced|approx|on_hold
  itemCount: number // sum of quantity over ALL groups
  groupCount: number // rows in `items` before any truncation
  pricedCount: number // quantity with status priced|approx|on_hold (approx IS counted)
  approxCount: number // subset of pricedCount with status approx
  onHoldCount: number // subset of pricedCount with status on_hold
  unknownCount: number
  notMarketableCount: number
}

export type TruncatedReason = false | 'max_pages' | 'deadline' | 'budget' | 'payload'

export interface InventoryResponse {
  profile: SteamProfile
  appid: number
  items: InventoryItem[] // grouped; sorted by EUR line total desc
  totals: InventoryTotals
  truncated: TruncatedReason
  prices: { source: 'skinport' | null; updatedAt: string | null; stale: boolean } // stale = > 24 h; source null = DB unavailable
  fx: { base: 'EUR'; rates: { USD: number; GBP: number } | null; date: string | null }
  fetchedAt: string // when the Steam inventory was fetched (may be cached)
  fromCache: boolean
  staleInventory: boolean // served from expired cache because Steam failed
}

// ---- api_cache value shapes (server-side only, but typed here for tests) ----

export type PartialReason = false | 'deadline' | 'budget' | 'max_pages'

/** Compact raw grouping of one inventory row. Prices are NEVER stored here. */
export interface CompactGroup {
  k: string // classid_instanceid
  n: string // market_hash_name
  nm: string // name
  t: string // type
  i: string // icon hash ('' = none/invalid)
  c?: string // validated name colour
  q: number // quantity
  m: boolean // marketable
  tr: boolean // tradable
  h: string | null // heldUntil: ISO date, normalised at fetch time (see §6.2)
}

export interface InventoryCacheValue {
  v: 1
  partial: PartialReason
  groups: CompactGroup[]
}

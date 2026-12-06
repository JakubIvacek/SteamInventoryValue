// Pure pricing logic (§6): variant resolution, status assignment, totals, payload valve. No I/O.
import type { CompactGroup, InventoryItem, InventoryTotals } from '../../shared/apiTypes.js'

/** One row of the get_prices jsonb array. */
export interface PriceRow {
  n: string // market_hash_name
  v: string // variant ('' when none)
  p: number | null // price_cents
  q: number
  u: string // updated_at
}

export type PriceIndex = Map<string, PriceRow[]>

export function indexPrices(rows: PriceRow[]): PriceIndex {
  const idx: PriceIndex = new Map()
  for (const r of rows) {
    const list = idx.get(r.n)
    if (list) list.push(r)
    else idx.set(r.n, [r])
  }
  return idx
}

export interface ResolvedPrice {
  cents: number
  approx: boolean
}

const DOPPLER_PHASE_RE = /^Phase [1-4]$/

/**
 * §6.4 variant resolution. '' variant is used directly. Otherwise min over Phase 1-4 (D5: never overstate; gems
 * excluded), else min over all variants; both flagged approx. TF2 `Unusual ` names are effect-agnostic -> approx.
 */
export function resolvePrice(appid: number, name: string, rows: PriceRow[] | undefined): ResolvedPrice | null {
  if (!rows) return null
  const priced = rows.filter((r): r is PriceRow & { p: number } => typeof r.p === 'number')
  if (priced.length === 0) return null
  const unusualApprox = appid === 440 && name.startsWith('Unusual ')

  const direct = priced.find((r) => r.v === '')
  if (direct) return { cents: direct.p, approx: unusualApprox }

  const phases = priced.filter((r) => DOPPLER_PHASE_RE.test(r.v))
  const pool = phases.length > 0 ? phases : priced
  return { cents: Math.min(...pool.map((r) => r.p)), approx: true }
}

export function buildItems(groups: CompactGroup[], prices: PriceIndex, appid: number, nowMs: number): InventoryItem[] {
  return groups.map((g) => {
    const resolved = resolvePrice(appid, g.n, prices.get(g.n))
    let status: InventoryItem['priceStatus']
    let unit: number | null = null
    if (g.m) {
      if (resolved) {
        unit = resolved.cents
        status = resolved.approx ? 'approx' : 'priced'
      } else status = 'unknown'
    } else if (g.h !== null && Date.parse(g.h) > nowMs && resolved) {
      // §6.2: temporarily held AND a price row exists (stops permanently unmarketable items being valued).
      unit = resolved.cents
      status = 'on_hold'
    } else status = 'not_marketable'

    const item: InventoryItem = {
      key: g.k,
      marketHashName: g.n,
      name: g.nm,
      type: g.t,
      iconUrl: g.i,
      quantity: g.q,
      marketable: g.m,
      tradable: g.tr,
      unitPriceCents: unit,
      priceStatus: status,
    }
    if (g.c) item.nameColor = g.c
    return item
  })
}

export const lineTotalCents = (i: InventoryItem): number => (i.unitPriceCents ?? 0) * i.quantity

/** Sorted by EUR line total desc; unpriced rows (total 0) naturally fall to the tail. */
export function sortItems(items: InventoryItem[]): InventoryItem[] {
  return [...items].sort(
    (a, b) => lineTotalCents(b) - lineTotalCents(a) || b.quantity - a.quantity || a.name.localeCompare(b.name),
  )
}

export function computeTotals(items: InventoryItem[]): InventoryTotals {
  const t: InventoryTotals = {
    valueCents: 0,
    itemCount: 0,
    groupCount: items.length,
    pricedCount: 0,
    approxCount: 0,
    onHoldCount: 0,
    unknownCount: 0,
    notMarketableCount: 0,
  }
  for (const i of items) {
    t.itemCount += i.quantity
    switch (i.priceStatus) {
      case 'priced':
        t.pricedCount += i.quantity
        t.valueCents += lineTotalCents(i)
        break
      case 'approx':
        t.pricedCount += i.quantity
        t.approxCount += i.quantity
        t.valueCents += lineTotalCents(i)
        break
      case 'on_hold':
        t.pricedCount += i.quantity
        t.onHoldCount += i.quantity
        t.valueCents += lineTotalCents(i)
        break
      case 'unknown':
        t.unknownCount += i.quantity
        break
      case 'not_marketable':
        t.notMarketableCount += i.quantity
        break
    }
  }
  return t
}

/**
 * §7 step 9. `items` must already be sorted by value desc, so dropping from the tail removes unknown /
 * not_marketable rows first, then the lowest line totals. `baseBytes` = serialized size of the response with
 * `items: []`. Totals are computed by the caller BEFORE this, so they stay complete.
 */
export function applyPayloadValve(
  items: InventoryItem[],
  baseBytes: number,
  maxBytes: number,
): { items: InventoryItem[]; truncated: boolean } {
  const sizes = items.map((i) => Buffer.byteLength(JSON.stringify(i)) + 1)
  let total = baseBytes + sizes.reduce((a, b) => a + b, 0)
  if (total <= maxBytes) return { items, truncated: false }
  let keep = items.length
  while (keep > 0 && total > maxBytes) {
    keep--
    total -= sizes[keep]!
  }
  return { items: items.slice(0, keep), truncated: true }
}

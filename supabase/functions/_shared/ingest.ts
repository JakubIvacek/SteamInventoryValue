// Pure Skinport -> prices mapping. No imports on purpose: shared by the Deno edge function and vitest.

export interface SkinportItem {
  market_hash_name: string
  version?: string | null
  suggested_price?: number | null
  min_price?: number | null
  median_price?: number | null
  quantity?: number | null
}

export interface PriceRowInsert {
  appid: number
  market_hash_name: string
  variant: string
  price_cents: number | null
  suggested_cents: number | null
  min_cents: number | null
  median_cents: number | null
  quantity: number
  source: 'skinport'
  updated_at: string
}

export const UPSERT_BATCH_SIZE = 1000

/** Math.round(100 * x) for a finite number, else null (round, never floor/truncate). */
export function toCents(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(100 * value) : null
}

export function mapSkinportItem(item: SkinportItem, appid: number, updatedAt: string): PriceRowInsert | null {
  if (typeof item.market_hash_name !== 'string' || item.market_hash_name === '') return null
  const suggested = toCents(item.suggested_price)
  const median = toCents(item.median_price)
  const min = toCents(item.min_price)
  return {
    appid,
    market_hash_name: item.market_hash_name,
    variant: item.version ?? '',
    price_cents: suggested ?? median ?? min, // D2: suggested -> median -> min
    suggested_cents: suggested,
    min_cents: min,
    median_cents: median,
    quantity: typeof item.quantity === 'number' && Number.isFinite(item.quantity) ? Math.trunc(item.quantity) : 0,
    source: 'skinport',
    updated_at: updatedAt,
  }
}

/**
 * Maps and dedupes by PK (appid, market_hash_name, variant); last row wins.
 * Postgres rejects an ON CONFLICT DO UPDATE batch that touches the same key twice.
 */
export function mapAndDedupe(items: SkinportItem[], appid: number, updatedAt: string): PriceRowInsert[] {
  const byKey = new Map<string, PriceRowInsert>()
  for (const item of items) {
    const row = mapSkinportItem(item, appid, updatedAt)
    if (row) byKey.set(`${row.market_hash_name}\u0000${row.variant}`, row)
  }
  return [...byKey.values()]
}

export function chunk<T>(rows: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size))
  return out
}

/** Constant-time string comparison (length is not secret for a fixed-size secret). */
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  let diff = x.length ^ y.length
  const len = Math.max(x.length, y.length)
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

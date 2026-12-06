// I/O side of pricing: get_prices RPC (chunked), price_sources and fx_rates reads. All fail-open.
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { indexPrices, type PriceIndex, type PriceRow } from './pricing.js'
import { getSupabase } from './supabase.js'

export const PRICE_CHUNK = 2000
const STALE_AFTER_MS = 24 * 3600 * 1000

export function chunkNames(names: string[], size = PRICE_CHUNK): string[][] {
  const out: string[][] = []
  for (let i = 0; i < names.length; i += size) out.push(names.slice(i, i + size))
  return out
}

/** null = DB unavailable (all marketable items become `unknown`). */
export async function fetchPriceIndex(appid: number, names: string[]): Promise<PriceIndex | null> {
  const db = getSupabase()
  if (!db) return null
  if (names.length === 0) return new Map()
  try {
    const results = await Promise.all(
      chunkNames(names).map(async (chunk) => {
        const { data, error } = await db.rpc('get_prices', { p_appid: appid, p_names: chunk })
        if (error || !Array.isArray(data)) throw new Error(error?.message ?? 'get_prices returned non-array')
        return data as PriceRow[]
      }),
    )
    return indexPrices(results.flat())
  } catch (e) {
    console.error('get_prices failed', e instanceof Error ? e.message : e)
    return null
  }
}

export async function fetchPriceMeta(appid: number, index: PriceIndex | null): Promise<InventoryResponse['prices']> {
  if (index === null) return { source: null, updatedAt: null, stale: false }
  let updatedAt: string | null = null
  const db = getSupabase()
  if (db) {
    try {
      const { data, error } = await db
        .from('price_sources')
        .select('last_success_at')
        .eq('appid', appid)
        .maybeSingle()
      if (!error && data?.last_success_at) updatedAt = data.last_success_at as string
    } catch (e) {
      console.error('price_sources read failed', e instanceof Error ? e.message : e)
    }
  }
  if (!updatedAt) {
    // Fall back to the newest row we just read.
    for (const rows of index.values()) for (const r of rows) if (!updatedAt || r.u > updatedAt) updatedAt = r.u
  }
  // No timestamp at all means prices were never loaded, which is "not available yet", not "stale".
  const stale = updatedAt !== null && Date.now() - Date.parse(updatedAt) > STALE_AFTER_MS
  return { source: 'skinport', updatedAt, stale }
}

export async function fetchFx(): Promise<InventoryResponse['fx']> {
  const none: InventoryResponse['fx'] = { base: 'EUR', rates: null, date: null }
  const db = getSupabase()
  if (!db) return none
  try {
    const { data, error } = await db.from('fx_rates').select('quote, rate, rate_date')
    if (error || !data) return none
    const usd = data.find((r) => r.quote === 'USD')
    const gbp = data.find((r) => r.quote === 'GBP')
    if (!usd || !gbp) return none
    const date = [usd.rate_date, gbp.rate_date].sort()[0] as string
    return { base: 'EUR', rates: { USD: Number(usd.rate), GBP: Number(gbp.rate) }, date }
  } catch (e) {
    console.error('fx read failed', e instanceof Error ? e.message : e)
    return none
  }
}

import { describe, expect, it } from 'vitest'
import { chunk, mapAndDedupe, mapSkinportItem, timingSafeEqual, toCents } from '../supabase/functions/_shared/ingest.ts'

const T = '2026-12-04T00:00:00.000Z'

describe('ingest mapping (§6.3)', () => {
  it('rounds, never truncates (0.29 * 100 = 28.999…)', () => {
    expect(toCents(0.29)).toBe(29)
    expect(toCents(1.005)).toBe(100) // 100.49999… -> 100: Math.round semantics, documented
    expect(toCents(null)).toBeNull()
    expect(toCents(Number.NaN)).toBeNull()
  })
  it('chooses suggested -> median -> min', () => {
    const base = { market_hash_name: 'A' }
    expect(mapSkinportItem({ ...base, suggested_price: 1, median_price: 2, min_price: 3 }, 730, T)!.price_cents).toBe(100)
    expect(mapSkinportItem({ ...base, suggested_price: null, median_price: 2, min_price: 3 }, 730, T)!.price_cents).toBe(200)
    expect(mapSkinportItem({ ...base, min_price: 3 }, 730, T)!.price_cents).toBe(300)
    expect(mapSkinportItem(base, 730, T)!.price_cents).toBeNull()
  })
  it("variant = version ?? ''", () => {
    expect(mapSkinportItem({ market_hash_name: 'A', version: null }, 730, T)!.variant).toBe('')
    expect(mapSkinportItem({ market_hash_name: 'A', version: 'Phase 2' }, 730, T)!.variant).toBe('Phase 2')
  })
  it('dedupes by PK, last row wins, keeps distinct variants', () => {
    const rows = mapAndDedupe(
      [
        { market_hash_name: 'A', suggested_price: 1 },
        { market_hash_name: 'A', suggested_price: 2 },
        { market_hash_name: 'A', version: 'Ruby', suggested_price: 9 },
        { market_hash_name: '' },
      ],
      730, T,
    )
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.variant === '')!.price_cents).toBe(200)
  })
  it('chunks into batches', () => {
    expect(chunk(Array.from({ length: 2500 }, (_, i) => i), 1000).map((c) => c.length)).toEqual([1000, 1000, 500])
  })
  it('timingSafeEqual', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true)
    expect(timingSafeEqual('abc', 'abd')).toBe(false)
    expect(timingSafeEqual('abc', 'abcd')).toBe(false)
    expect(timingSafeEqual('', '')).toBe(true)
  })
})

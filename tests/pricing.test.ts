import { describe, expect, it } from 'vitest'
import type { CompactGroup } from '../shared/apiTypes.js'
import { chunkNames } from '../api/_lib/prices.js'
import { applyPayloadValve, buildItems, computeTotals, indexPrices, resolvePrice, sortItems, type PriceRow } from '../api/_lib/pricing.js'

const row = (n: string, v: string, p: number | null): PriceRow => ({ n, v, p, q: 1, u: '2026-01-01T00:00:00Z' })
const group = (k: string, n: string, q: number, m: boolean, h: string | null = null): CompactGroup => ({
  k, n, nm: n, t: 't', i: '', q, m, tr: true, h,
})
const NOW = Date.parse('2026-12-04T00:00:00Z')

describe('resolvePrice (§6.4)', () => {
  it("uses the '' variant directly, not approx", () => {
    expect(resolvePrice(730, 'Case', [row('Case', '', 85)])).toEqual({ cents: 85, approx: false })
  })
  it('Doppler: min over Phase 1-4, ignores gems, approx', () => {
    const rows = [row('D', 'Phase 1', 900), row('D', 'Phase 2', 700), row('D', 'Phase 4', 800), row('D', 'Ruby', 50000), row('D', 'Phase 3', null)]
    expect(resolvePrice(730, 'D', rows)).toEqual({ cents: 700, approx: true })
  })
  it('falls back to min over all variants when there are no phases', () => {
    expect(resolvePrice(730, 'G', [row('G', 'Emerald', 9000), row('G', 'Sapphire', 7000)])).toEqual({ cents: 7000, approx: true })
  })
  it('TF2 Unusual is approx even with a direct row; other apps are not', () => {
    expect(resolvePrice(440, 'Unusual Team Captain', [row('x', '', 1000)])).toEqual({ cents: 1000, approx: true })
    expect(resolvePrice(570, 'Unusual Thing', [row('x', '', 1000)])).toEqual({ cents: 1000, approx: false })
  })
  it('null when no usable price', () => {
    expect(resolvePrice(730, 'A', undefined)).toBeNull()
    expect(resolvePrice(730, 'A', [row('A', '', null)])).toBeNull()
  })
})

describe('buildItems + on-hold (§6.2)', () => {
  const idx = indexPrices([row('Held', '', 500), row('Cased', '', 100), row('Dop', 'Phase 1', 300)])
  const far = '9999-12-31T00:00:00.000Z'
  const items = buildItems(
    [
      group('1', 'Cased', 2, true),
      group('2', 'Held', 1, false, far),
      group('3', 'NoPriceHeld', 1, false, far), // held but no price row -> not_marketable
      group('4', 'Held', 1, false, null), // permanently unmarketable even though a price exists
      group('5', 'Missing', 1, true),
      group('6', 'Dop', 1, true),
      group('7', 'Held', 1, false, '2020-01-01T00:00:00Z'), // hold already expired
    ],
    idx, 730, NOW,
  )
  const byKey = Object.fromEntries(items.map((i) => [i.key, i]))
  it('assigns statuses', () => {
    expect(byKey['1']!.priceStatus).toBe('priced')
    expect(byKey['2']!.priceStatus).toBe('on_hold')
    expect(byKey['2']!.unitPriceCents).toBe(500)
    expect(byKey['3']!.priceStatus).toBe('not_marketable')
    expect(byKey['4']!.priceStatus).toBe('not_marketable')
    expect(byKey['5']!.priceStatus).toBe('unknown')
    expect(byKey['6']!.priceStatus).toBe('approx')
    expect(byKey['7']!.priceStatus).toBe('not_marketable')
  })
  it('totals satisfy the §7 invariants', () => {
    const t = computeTotals(items)
    expect(t.valueCents).toBe(2 * 100 + 500 + 300)
    expect(t.pricedCount + t.unknownCount + t.notMarketableCount).toBe(t.itemCount)
    expect(t.approxCount).toBe(1)
    expect(t.onHoldCount).toBe(1)
    expect(t.groupCount).toBe(7)
  })
  it('sorts by line total desc with unpriced last', () => {
    const sorted = sortItems(items)
    expect(sorted[0]!.key).toBe('2')
    expect(['unknown', 'not_marketable']).toContain(sorted.at(-1)!.priceStatus)
  })
})

describe('applyPayloadValve (§7 step 9)', () => {
  const mk = (n: number) => Array.from({ length: n }, (_, i) => ({
    key: String(i), marketHashName: 'n', name: 'n', type: 't', iconUrl: '', quantity: 1, marketable: true, tradable: true,
    unitPriceCents: 1000 - i, priceStatus: 'priced' as const,
  }))
  it('keeps everything under the limit', () => {
    const r = applyPayloadValve(mk(10), 100, 1_000_000)
    expect(r.truncated).toBe(false)
    expect(r.items).toHaveLength(10)
  })
  it('drops from the tail until it fits, keeping the most valuable', () => {
    const items = mk(100)
    const one = Buffer.byteLength(JSON.stringify(items[0])) + 1
    const r = applyPayloadValve(items, 0, one * 40 + 5)
    expect(r.truncated).toBe(true)
    expect(r.items).toHaveLength(40)
    expect(r.items[0]!.key).toBe('0')
  })
  it('returns a shorter copy without touching the input, so totals must be taken before it', () => {
    const items = mk(100)
    const full = computeTotals(items)
    const r = applyPayloadValve(items, 0, 500)
    expect(items).toHaveLength(100)
    expect(r.items.length).toBeLessThan(100)
    expect(full.itemCount).toBe(100)
    expect(computeTotals(r.items).itemCount).toBeLessThan(full.itemCount)
  })
})

describe('chunkNames', () => {
  it('chunks to <= 2000', () => {
    const names = Array.from({ length: 4500 }, (_, i) => String(i))
    expect(chunkNames(names).map((c) => c.length)).toEqual([2000, 2000, 500])
    expect(chunkNames([])).toEqual([])
  })
})

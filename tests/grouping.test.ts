import { describe, expect, it } from 'vitest'
import { detectHeldUntil, groupAssets, HELD_FAR_FUTURE } from '../api/_lib/steamInventory.js'

describe('groupAssets', () => {
  const descriptions = [
    { classid: '1', instanceid: '0', market_hash_name: 'Case', name: 'Case', type: 'Container', icon_url: 'abc_DEF-1', name_color: 'D2D2D2', marketable: 1, tradable: 1 },
    { classid: '2', instanceid: '5', market_hash_name: 'Knife', name: 'Knife', type: 'Knife', icon_url: 'bad icon<script>', name_color: 'zzz', marketable: 0, tradable: 0, market_marketable_restriction: 7 },
  ]
  const assets = [
    { classid: '1', instanceid: '0', amount: '3' },
    { classid: '1', instanceid: '0', amount: '2' },
    { classid: '2', instanceid: '5', amount: '1' },
    { classid: '9', instanceid: '0', amount: '1' }, // no description -> dropped
  ]
  const groups = groupAssets(assets, descriptions)

  it('sums amounts per classid+instanceid and drops undescribed assets', () => {
    expect(groups).toHaveLength(2)
    expect(groups.find((g) => g.k === '1_0')?.q).toBe(5)
  })
  it('sanitises colour and icon', () => {
    const c = groups.find((g) => g.k === '1_0')!
    expect(c.c).toBe('d2d2d2')
    expect(c.i).toBe('abc_DEF-1')
    const k = groups.find((g) => g.k === '2_5')!
    expect(k.c).toBeUndefined()
    expect(k.i).toBe('')
  })
  it('maps flags and caps text length', () => {
    const k = groups.find((g) => g.k === '2_5')!
    expect(k.m).toBe(false)
    expect(k.h).toBe(HELD_FAR_FUTURE)
    const long = groupAssets([{ classid: '3', instanceid: '0' }], [{ classid: '3', instanceid: '0', name: 'x'.repeat(500), market_hash_name: 'y'.repeat(500) }])
    expect(long[0]!.nm).toHaveLength(200)
    expect(long[0]!.n).toHaveLength(200)
  })
  it('keeps same market_hash_name with different instanceid as separate groups', () => {
    const g = groupAssets(
      [{ classid: '1', instanceid: '0' }, { classid: '1', instanceid: '7' }],
      [{ classid: '1', instanceid: '0', market_hash_name: 'A', name: 'A' }, { classid: '1', instanceid: '7', market_hash_name: 'A', name: 'A' }],
    )
    expect(g).toHaveLength(2)
  })
})

describe('detectHeldUntil', () => {
  it('flags restriction > 0 only', () => {
    expect(detectHeldUntil({ market_marketable_restriction: 7 })).toBe(HELD_FAR_FUTURE)
    expect(detectHeldUntil({ market_marketable_restriction: 0 })).toBeNull()
    expect(detectHeldUntil({})).toBeNull()
  })
})

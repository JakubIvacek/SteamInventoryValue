import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { memHit } from '../api/_lib/rateLimit.js'

describe('in-memory limiter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('pruning a minute-window entry does not reset an hour-window counter', () => {
    vi.setSystemTime(Math.floor(Date.now() / 3_600_000) * 3_600_000 + 1000 + 3_600_000 * 1000) // start of an hour
    expect([memHit('h', 3600, 2), memHit('h', 3600, 2), memHit('h', 3600, 2)]).toEqual([true, true, false])
    vi.setSystemTime(Date.now() + 61_000)
    memHit('m', 60, 10) // triggers a prune
    expect(memHit('h', 3600, 2)).toBe(false)
  })

  it('resets in the next window and prunes expired entries', () => {
    vi.setSystemTime(Math.floor(Date.now() / 60_000) * 60_000 + 1000 + 600_000_000)
    expect(memHit('k', 60, 1)).toBe(true)
    expect(memHit('k', 60, 1)).toBe(false)
    vi.setSystemTime(Date.now() + 120_000)
    expect(memHit('k', 60, 1)).toBe(true)
  })
})

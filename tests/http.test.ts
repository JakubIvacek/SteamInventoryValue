import { describe, expect, it } from 'vitest'
import { canonicalParams, parseCanonicalInt } from '../api/_lib/http.js'

const p = (qs: string) => canonicalParams(new URL(`https://x.test/api/inventory${qs}`), ['steamid', 'appid'])

describe('canonicalParams', () => {
  it('accepts the allowed params once', () => {
    expect(p('?steamid=1&appid=730')).toEqual({ steamid: '1', appid: '730' })
    expect(p('')).toEqual({})
  })
  it('rejects reordered params', () => expect(p('?appid=730&steamid=1')).toBeNull())
  it('rejects percent-encoded values and keys', () => {
    expect(p('?steamid=1&appid=%37%33%30')).toBeNull()
    expect(p('?steamid=1&%61ppid=730')).toBeNull()
  })
  it('rejects a trailing & or empty pairs', () => expect(p('?steamid=1&appid=730&')).toBeNull())
  it('rejects unknown params', () => expect(p('?steamid=1&appid=730&x=1')).toBeNull())
  it('rejects duplicates', () => expect(p('?steamid=1&steamid=2&appid=730')).toBeNull())
  it('rejects surrounding whitespace', () => expect(p('?steamid=%201&appid=730')).toBeNull())
})

describe('parseCanonicalInt', () => {
  it('accepts plain ints', () => expect(parseCanonicalInt('730')).toBe(730))
  it('rejects leading zeros, signs, decimals, junk', () => {
    for (const b of ['0730', '+730', '-1', '7.3', '', 'abc', '0', '99999999999']) expect(parseCanonicalInt(b), b).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { convertLine, convertTotal, convertUnit, formatMoney, lineTotalEurCents, rateFor } from '../src/utils/money.js'

describe('money (§6.5)', () => {
  it('EUR line total is exact integer math', () => expect(lineTotalEurCents(1999, 3)).toBe(5997))
  it('rounds the converted LINE total once, not unit x qty', () => {
    const rate = 1.085
    expect(convertUnit(333, rate)).toBe(361) // 361.305
    expect(convertLine(333, 3, rate)).toBe(1084) // round(1083.915); unit-rounded x 3 would be 1083
    expect(convertUnit(333, rate) * 3).not.toBe(convertLine(333, 3, rate))
  })
  it('grand total converts the EUR integer sum', () => expect(convertTotal(123456, 0.845)).toBe(104320))
  it('rounds half up like Math.round', () => expect(convertUnit(5, 0.5)).toBe(3))
  it('rateFor handles EUR and missing fx', () => {
    expect(rateFor('EUR', null)).toBe(1)
    expect(rateFor('USD', null)).toBeNull()
    expect(rateFor('GBP', { USD: 1.1, GBP: 0.8 })).toBe(0.8)
  })
  it('formats via Intl', () => expect(formatMoney(12345, 'EUR', 'en-US')).toBe('€123.45'))
})

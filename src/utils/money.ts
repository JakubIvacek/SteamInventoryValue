// §6.5 money rules. All stored prices are EUR integer cents; conversion happens only at display time.
import type { InventoryResponse } from '../../shared/apiTypes.js'

export type Currency = 'EUR' | 'USD' | 'GBP'
export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP']

/** EUR line total: exact integers. */
export const lineTotalEurCents = (unitCents: number, quantity: number): number => unitCents * quantity

/** Displayed unit price = round(unit * rate). */
export const convertUnit = (unitEurCents: number, rate: number): number => Math.round(unitEurCents * rate)

/** Displayed line total: convert the EUR line total and round ONCE (never unit-rounded x qty). */
export const convertLine = (unitEurCents: number, quantity: number, rate: number): number =>
  Math.round(lineTotalEurCents(unitEurCents, quantity) * rate)

/** Grand total from the EUR integer sum. May differ from the sum of displayed lines by a few cents. */
export const convertTotal = (totalEurCents: number, rate: number): number => Math.round(totalEurCents * rate)

export function rateFor(currency: Currency, rates: InventoryResponse['fx']['rates']): number | null {
  if (currency === 'EUR') return 1
  return rates ? rates[currency] : null
}

export function formatMoney(cents: number, currency: Currency, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100)
}

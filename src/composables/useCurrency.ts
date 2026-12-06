import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { CURRENCIES, convertLine, convertTotal, convertUnit, formatMoney, rateFor, type Currency } from '../utils/money'
import { useAppLocale } from './useAppLocale'

type Rates = InventoryResponse['fx']['rates']

const KEY = 'steaminvvalue:currency'

function load(): Currency {
  try {
    const v = localStorage.getItem(KEY)
    return CURRENCIES.includes(v as Currency) ? (v as Currency) : 'EUR'
  } catch {
    return 'EUR'
  }
}

// Shared across components so every price on the page switches together.
const selected = ref<Currency>(load())

export function setCurrency(c: Currency) {
  selected.value = c
  try {
    localStorage.setItem(KEY, c)
  } catch {
    // not persisted — fine
  }
}

/** Display currency + §6.5 conversion/format helpers. Falls back to EUR (and `enabled=false`) when fx rates are missing. */
export function useCurrency(fx: MaybeRefOrGetter<Rates | null | undefined>) {
  const { intlLocale } = useAppLocale()
  const rates = computed(() => toValue(fx) ?? null)
  const enabled = computed(() => rates.value !== null)
  const currency = computed<Currency>(() => (enabled.value ? selected.value : 'EUR'))
  const rate = computed(() => rateFor(currency.value, rates.value) ?? 1)
  const fmt = (cents: number) => formatMoney(cents, currency.value, intlLocale.value)

  return {
    currency,
    enabled,
    setCurrency,
    /** Unit price (EUR cents) -> formatted string. */
    unit: (unitEurCents: number) => fmt(convertUnit(unitEurCents, rate.value)),
    /** unit * quantity, converted once. */
    line: (unitEurCents: number, quantity: number) => fmt(convertLine(unitEurCents, quantity, rate.value)),
    /** Any EUR-cent amount (line total or grand total) -> formatted string. */
    total: (eurCents: number) => fmt(convertTotal(eurCents, rate.value)),
  }
}

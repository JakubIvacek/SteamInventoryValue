import { computed, ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { getGame } from '../../shared/games.js'
import { isSteamId64 } from '../../shared/steamid.js'
import { ApiError, fetchInventory } from '../api/client'

const TTL_MS = 5 * 60_000
const cache = new Map<string, { at: number; data: InventoryResponse }>()
export const TOP_N = 10

export const isValued = (i: InventoryItem) =>
  i.priceStatus === 'priced' || i.priceStatus === 'approx' || i.priceStatus === 'on_hold'

/** EUR line total in cents; null when the item has no value. */
export const lineEur = (i: InventoryItem): number | null => (i.unitPriceCents === null ? null : i.unitPriceCents * i.quantity)

export interface ValueSlice {
  key: string
  name: string
  eurCents: number
  isOther: boolean
}

export function useInventory(steamid: MaybeRefOrGetter<string>, appid: MaybeRefOrGetter<number>) {
  const data = shallowRef<InventoryResponse | null>(null)
  const error = shallowRef<ApiError | null>(null)
  const loading = ref(false)
  let seq = 0

  async function load(force = false) {
    const id = toValue(steamid)
    const app = toValue(appid)
    const mine = ++seq
    error.value = null
    if (!isSteamId64(id)) {
      data.value = null
      error.value = new ApiError('INVALID_INPUT', 400, 'Invalid SteamID64')
      loading.value = false
      return
    }
    if (!getGame(app)) {
      data.value = null
      error.value = new ApiError('INVALID_APPID', 400, 'Unsupported appid')
      loading.value = false
      return
    }
    const key = `${id}:${app}`
    const hit = cache.get(key)
    if (!force && hit && Date.now() - hit.at < TTL_MS) {
      data.value = hit.data
      loading.value = false
      return
    }
    data.value = null
    loading.value = true
    try {
      const res = await fetchInventory(id, app)
      if (mine !== seq) return
      data.value = res
      // Partial / stale results are not worth keeping: the user should get a fresh attempt on retry.
      if (!res.staleInventory && (res.truncated === false || res.truncated === 'max_pages' || res.truncated === 'payload')) {
        cache.set(key, { at: Date.now(), data: res })
      }
    } catch (e) {
      if (mine !== seq) return
      error.value = e instanceof ApiError ? e : new ApiError('INTERNAL', 500, e instanceof Error ? e.message : 'Unknown error')
    } finally {
      if (mine === seq) loading.value = false
    }
  }

  watch([() => toValue(steamid), () => toValue(appid)], () => void load(), { immediate: true })

  const top = computed<InventoryItem[]>(() => {
    const items = data.value?.items ?? []
    return items
      .filter((i) => isValued(i) && (lineEur(i) ?? 0) > 0)
      .sort((a, b) => (lineEur(b) ?? 0) - (lineEur(a) ?? 0))
      .slice(0, TOP_N)
  })

  /** Top 10 + "other" so the slices add up to totals.valueCents (rate-independent EUR values). */
  const slices = computed<ValueSlice[]>(() => {
    const d = data.value
    if (!d) return []
    const out: ValueSlice[] = top.value.map((i) => ({ key: i.key, name: i.name, eurCents: lineEur(i) ?? 0, isOther: false }))
    const rest = d.totals.valueCents - out.reduce((s, x) => s + x.eurCents, 0)
    if (rest > 0) out.push({ key: 'other', name: '', eurCents: rest, isOther: true })
    return out
  })

  return { data, error, loading, reload: () => load(true), top, slices }
}

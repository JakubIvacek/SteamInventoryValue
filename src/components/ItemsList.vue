<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { lineEur } from '../composables/useInventory'
import { nameParts } from '../utils/itemName'
import { safeColor } from '../utils/safe'
import ItemIcon from './ItemIcon.vue'

type SortKey = 'name' | 'quantity' | 'unit' | 'total'
type SortDir = 'asc' | 'desc'
type Filter = 'all' | 'hold' | 'noPrice'
const PAGE_SIZE = 50
const SORT_KEYS: SortKey[] = ['name', 'quantity', 'unit', 'total']
const FILTERS: Filter[] = ['all', 'hold', 'noPrice']

const props = defineProps<{ items: InventoryItem[]; rates: InventoryResponse['fx']['rates'] }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.rates)
const nf = computed(() => new Intl.NumberFormat(intlLocale.value))

const sortKey = ref<SortKey>('total')
const sortDir = ref<SortDir>('desc')
const query = ref('')
const filter = ref<Filter>('all')
const limit = ref(PAGE_SIZE)

watch([query, filter, sortKey, sortDir], () => (limit.value = PAGE_SIZE))

const matchesFilter = (i: InventoryItem, f: Filter) =>
  f === 'all' || (f === 'hold' ? i.priceStatus === 'on_hold' : i.priceStatus === 'unknown' || i.priceStatus === 'not_marketable')
const counts = computed<Record<Filter, number>>(() => ({
  all: props.items.length,
  hold: props.items.filter((i) => matchesFilter(i, 'hold')).length,
  noPrice: props.items.filter((i) => matchesFilter(i, 'noPrice')).length,
}))

function setSort(key: SortKey) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'name' ? 'asc' : 'desc'
  }
}

const filtered = computed(() => {
  const q = query.value.trim().toLocaleLowerCase(intlLocale.value)
  return props.items.filter((i) => matchesFilter(i, filter.value) && (!q || i.name.toLocaleLowerCase(intlLocale.value).includes(q) || i.marketHashName.toLocaleLowerCase(intlLocale.value).includes(q)))
})

const sorted = computed(() => {
  const dir = sortDir.value === 'asc' ? 1 : -1
  const collator = new Intl.Collator(intlLocale.value, { numeric: true, sensitivity: 'base' })
  const num = (i: InventoryItem): number | null =>
    sortKey.value === 'quantity' ? i.quantity : sortKey.value === 'unit' ? i.unitPriceCents : lineEur(i)
  return [...filtered.value].sort((a, b) => {
    if (sortKey.value === 'name') return dir * collator.compare(a.name, b.name)
    const x = num(a)
    const y = num(b)
    if (x === null && y === null) return collator.compare(a.name, b.name)
    if (x === null) return 1 // unpriced always last
    if (y === null) return -1
    return x === y ? collator.compare(a.name, b.name) : dir * (x - y)
  })
})

const visible = computed(() => sorted.value.slice(0, limit.value))
const SHOWING_DEBOUNCE_MS = 500
const showingText = computed(() => t('items.showing', { shown: nf.value.format(visible.value.length), total: nf.value.format(sorted.value.length) }))
// Screen readers get a debounced copy so typing in the search box does not announce every keystroke.
const announced = ref('')
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch(showingText, (txt) => {
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => (announced.value = txt), SHOWING_DEBOUNCE_MS)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(announceTimer))

const remaining = computed(() => sorted.value.length - visible.value.length)
const ariaSort = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : 'none')
const arrow = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'asc' ? '▲' : '▼') : '')
const swatch = (i: InventoryItem) => ({ color: safeColor(i.nameColor) ?? 'var(--rule-dash)' })
const filterLabel = (f: Filter) => t(`items.filter.${f}`)
</script>

<template>
  <section id="all" class="all" aria-labelledby="all-h">
    <div class="bar">
      <h2 id="all-h">{{ t('items.title') }} <span class="mono n">{{ t('items.lines', { n: nf.format(items.length) }, items.length) }}</span></h2>
      <div class="tools">
        <label for="item-search" class="sr-only">{{ t('items.search') }}</label>
        <input id="item-search" v-model="query" class="control search" type="search" :placeholder="t('items.searchPlaceholder')" autocomplete="off" />
        <div class="chips" role="group" :aria-label="t('items.filterBy')">
          <button
            v-for="f in FILTERS"
            :key="f"
            type="button"
            class="chip"
            :aria-pressed="filter === f"
            @click="filter = f"
          >{{ filterLabel(f) }}{{ ' ' }}<span v-if="f !== 'all'" class="mono cnt">{{ nf.format(counts[f]) }}</span></button>
          <span class="select sortsel">
            <label for="sort-key" class="sr-only">{{ t('items.sortBy') }}</label>
            <select id="sort-key" class="chip" :value="sortKey" @change="setSort(($event.target as HTMLSelectElement).value as SortKey)">
              <option v-for="k in SORT_KEYS" :key="k" :value="k">{{ t('items.sortLabel', { by: t(`items.sort.${k}`) }) }}</option>
            </select>
          </span>
          <button type="button" class="chip dir sortsel" :aria-label="sortDir === 'asc' ? t('items.asc') : t('items.desc')" @click="sortDir = sortDir === 'asc' ? 'desc' : 'asc'">
            {{ sortDir === 'asc' ? '▲' : '▼' }}
          </button>
        </div>
      </div>
    </div>

    <div role="table" aria-labelledby="all-h">
    <div class="row head mono" role="row">
      <span role="columnheader" />
      <span role="columnheader" :aria-sort="ariaSort('name')"><button type="button" @click="setSort('name')">{{ t('items.colItem') }} <span aria-hidden="true">{{ arrow('name') }}</span></button></span>
      <span role="columnheader" class="r" :aria-sort="ariaSort('quantity')"><button type="button" class="r" @click="setSort('quantity')">{{ t('items.colQty') }} <span aria-hidden="true">{{ arrow('quantity') }}</span></button></span>
      <span role="columnheader" class="r" :aria-sort="ariaSort('unit')"><button type="button" class="r" @click="setSort('unit')">{{ t('items.colUnit') }} <span aria-hidden="true">{{ arrow('unit') }}</span></button></span>
      <span role="columnheader" class="r" :aria-sort="ariaSort('total')"><button type="button" class="r" @click="setSort('total')">{{ t('items.colTotal') }} <span aria-hidden="true">{{ arrow('total') }}</span></button></span>
    </div>
    <ul v-if="sorted.length > 0" class="rows" role="rowgroup">
      <li v-for="i in visible" :key="i.key" class="row" role="row" :class="{ dim: i.unitPriceCents === null }">
        <span role="cell" class="cell"><ItemIcon :icon="i.iconUrl" /></span>
        <div class="who" role="cell">
          <div class="nm">{{ nameParts(i).base }}</div>
          <div class="ty">
            <span class="sq" :style="swatch(i)" aria-hidden="true">■</span> <template v-if="nameParts(i).wear">{{ nameParts(i).wear }} · </template>{{ i.type }}
            <template v-if="i.priceStatus !== 'priced'"> · <span :class="i.priceStatus" :title="t(`items.statusHint.${i.priceStatus}`)">{{ i.priceStatus === 'approx' ? '≈ ' : '' }}{{ t(`items.status.${i.priceStatus}`) }}</span></template>
            <span v-if="i.quantity > 1 && i.unitPriceCents !== null" class="qline"> · {{ nf.format(i.quantity) }} × {{ cur.unit(i.unitPriceCents) }}</span>
          </div>
        </div>
        <span role="cell" class="r mono q"><span class="sr-only">{{ t('items.quantity') }}: </span>{{ nf.format(i.quantity) }}</span>
        <span role="cell" class="r mono u"><span class="sr-only">{{ t('items.colUnit') }}: </span>{{ i.unitPriceCents !== null ? cur.unit(i.unitPriceCents) : '—' }}</span>
        <span role="cell" class="r mono tot"><span class="sr-only">{{ t('items.colTotal') }}: </span>{{ i.unitPriceCents !== null ? cur.line(i.unitPriceCents, i.quantity) : '—' }}</span>
      </li>
    </ul>

    </div>
    <p v-if="sorted.length === 0" class="none">{{ query.trim() ? t('items.noMatch', { q: query.trim() }) : t('items.empty') }}</p>

    <div v-if="sorted.length" class="foot">
      <span class="mono" aria-hidden="true">{{ showingText }}</span>
      <span class="sr-only" aria-live="polite">{{ announced }}</span>
      <button v-if="remaining > 0" type="button" class="chip more" @click="limit += PAGE_SIZE">{{ t('items.showMore', { n: nf.format(Math.min(PAGE_SIZE, remaining)) }) }}</button>
    </div>
  </section>
</template>

<style scoped>
.all { max-width: 1040px; margin: 56px auto 0; padding: 0 24px; scroll-margin-top: 16px; }
.bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; justify-content: space-between; border-bottom: 1.5px solid var(--ink); padding-bottom: 12px; }
h2 { font-size: var(--text-lg); }
.n { font-size: 16px; font-weight: 400; color: var(--ink-2); }
.tools { display: flex; flex-wrap: wrap; gap: 8px; }
.search { width: 220px; font: 400 14px var(--font-mono); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  flex: none;
  min-height: var(--tap);
  padding: 0 14px;
  border: 1.5px solid var(--ink);
  border-radius: 0;
  background: transparent;
  color: var(--ink);
  font: 500 14px var(--font-body);
  cursor: pointer;
}
.chip:hover { background: var(--row-hover); }
.chip[aria-pressed='true'] { background: var(--ink); color: var(--paper); }
.sortsel { display: none; }
.select > .chip { padding-right: 34px; }

.row { display: grid; grid-template-columns: 56px minmax(0, 1fr) 70px 100px 110px; gap: 12px; align-items: center; padding: 10px 12px; border-bottom: 1px solid var(--rule-row); }
.rows { list-style: none; margin: 0; padding: 0; }
.rows .row:hover { background: var(--row-hover); }
.row.head { padding-top: 12px; padding-bottom: 8px; font-size: var(--text-xs); font-weight: 500; color: var(--ink-2); }
.head button { all: unset; cursor: pointer; text-align: left; min-height: 24px; }
.head .r { text-align: right; }
.head button:hover { color: var(--ink); }
.head button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.r { text-align: right; }
.cell { display: contents; }
.nm { font-weight: 600; font-size: 16px; overflow-wrap: anywhere; }
.ty { font-size: var(--text-sm); color: var(--ink-2); overflow-wrap: anywhere; }
.sq { font-size: 12px; }
.approx { color: var(--stamp); }
.on_hold { color: var(--ink); font-weight: 700; }
.q, .u { font-size: var(--text-body); }
.tot { font-weight: 600; font-size: var(--text-body); }
.dim { color: var(--muted); }
.dim .ty { color: var(--muted); }
.qline { display: none; }
.none { padding: 40px 0; text-align: center; color: var(--ink-2); overflow-wrap: anywhere; }
.foot { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-top: 16px; font-size: 14px; color: var(--ink-2); }
.more { padding: 0 18px; }

@media (max-width: 719px) {
  .all { margin-top: 36px; padding: 0 16px; }
  h2 { font-size: var(--text-lg); }
  .n { font-size: var(--text-sm); }
  .bar { display: block; border: 0; padding: 0; }
  .tools { display: block; }
  .search { width: 100%; margin-top: 10px; font-size: 15px; }
  .chips { margin-top: 8px; gap: 6px; }
  .chip { min-height: var(--tap); padding: 0 12px; }
  .select > .chip { width: auto; }
  .sortsel { display: inline-flex; align-items: center; }
  .row.head { display: none; }
  .rows { margin-top: 6px; border-top: 1.5px solid var(--ink); }
  .row { display: flex; gap: 10px; padding: 10px 0; }
  .who { flex: 1; min-width: 0; }
  .nm { font-size: var(--text-body); }
  .ty { font-size: var(--text-xs); }
  .q, .u { display: none; }
  .qline { display: inline; }
  .tot { font-size: 14px; }
  .foot { display: grid; gap: 10px; }
  .more { width: 100%; }
}
</style>

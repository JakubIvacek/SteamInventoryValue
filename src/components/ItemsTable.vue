<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { lineEur } from '../composables/useInventory'
import { safeColor } from '../utils/safe'
import ItemCard from './ItemCard.vue'
import ItemIcon from './ItemIcon.vue'
import StatusBadge from './StatusBadge.vue'

type SortKey = 'name' | 'quantity' | 'unit' | 'total'
type SortDir = 'asc' | 'desc'
const PAGE_SIZE = 100
const SORT_KEYS: SortKey[] = ['name', 'quantity', 'unit', 'total']

const props = defineProps<{ items: InventoryItem[]; rates: InventoryResponse['fx']['rates'] }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.rates)

const view = ref<'table' | 'grid'>('table')
const sortKey = ref<SortKey>('total')
const sortDir = ref<SortDir>('desc')
const query = ref('')
const limit = ref(PAGE_SIZE)

watch([query, sortKey, sortDir], () => (limit.value = PAGE_SIZE))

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
  return q ? props.items.filter((i) => i.name.toLocaleLowerCase(intlLocale.value).includes(q)) : props.items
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
const nf = computed(() => new Intl.NumberFormat(intlLocale.value))
const countLabel = computed(() => t('items.shown', { n: nf.value.format(sorted.value.length) }, sorted.value.length))
const ariaSort = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : 'none')
const arrow = (key: SortKey) => (sortKey.value === key ? (sortDir.value === 'asc' ? '▲' : '▼') : '')
const colorStyle = (i: InventoryItem) => {
  const c = safeColor(i.nameColor)
  return c ? { background: c } : undefined
}
</script>

<template>
  <section class="items card" :aria-label="t('items.title')">
    <div class="toolbar">
      <div class="search">
        <label for="item-search" class="sr-only">{{ t('items.search') }}</label>
        <input id="item-search" v-model="query" class="control" type="search" :placeholder="t('items.searchPlaceholder')" autocomplete="off" />
      </div>
      <div class="sort">
        <label for="sort-key" class="sr-only">{{ t('items.sortBy') }}</label>
        <select id="sort-key" class="control" :value="sortKey" @change="sortKey = ($event.target as HTMLSelectElement).value as SortKey">
          <option v-for="k in SORT_KEYS" :key="k" :value="k">{{ t('items.sortBy') }}: {{ t(`items.sort.${k}`) }}</option>
        </select>
        <button
          type="button"
          class="control dir"
          :aria-label="sortDir === 'asc' ? t('items.asc') : t('items.desc')"
          :title="sortDir === 'asc' ? t('items.asc') : t('items.desc')"
          @click="sortDir = sortDir === 'asc' ? 'desc' : 'asc'"
        >
          {{ sortDir === 'asc' ? '▲' : '▼' }}
        </button>
      </div>
      <div class="toggle" role="group" :aria-label="t('items.view')">
        <button type="button" class="control" :class="{ on: view === 'table' }" :aria-pressed="view === 'table'" @click="view = 'table'">
          {{ t('items.table') }}
        </button>
        <button type="button" class="control" :class="{ on: view === 'grid' }" :aria-pressed="view === 'grid'" @click="view = 'grid'">
          {{ t('items.grid') }}
        </button>
      </div>
    </div>
    <p class="count muted" aria-live="polite">{{ countLabel }}</p>

    <p v-if="sorted.length === 0 && query.trim()" class="empty">{{ t('items.noMatch', { q: query.trim() }) }}</p>

    <div v-else-if="view === 'table'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col" :aria-sort="ariaSort('name')">
              <button type="button" class="th" @click="setSort('name')">{{ t('items.colItem') }} <span aria-hidden="true">{{ arrow('name') }}</span></button>
            </th>
            <th scope="col" class="num" :aria-sort="ariaSort('quantity')">
              <button type="button" class="th" @click="setSort('quantity')">{{ t('items.colQty') }} <span aria-hidden="true">{{ arrow('quantity') }}</span></button>
            </th>
            <th scope="col" class="num hide-sm" :aria-sort="ariaSort('unit')">
              <button type="button" class="th" @click="setSort('unit')">{{ t('items.colUnit') }} <span aria-hidden="true">{{ arrow('unit') }}</span></button>
            </th>
            <th scope="col" class="num" :aria-sort="ariaSort('total')">
              <button type="button" class="th" @click="setSort('total')">{{ t('items.colTotal') }} <span aria-hidden="true">{{ arrow('total') }}</span></button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="i in visible" :key="i.key">
            <td class="item-cell">
              <ItemIcon :icon="i.iconUrl" :size="40" />
              <span class="rarity" :style="colorStyle(i)" aria-hidden="true" />
              <div class="names">
                <span class="name">{{ i.name }}</span>
                <span class="type">{{ i.type }}</span>
                <StatusBadge :status="i.priceStatus" class="badge" />
              </div>
            </td>
            <td class="num">{{ nf.format(i.quantity) }}</td>
            <td class="num hide-sm">{{ i.unitPriceCents !== null ? cur.unit(i.unitPriceCents) : '–' }}</td>
            <td class="num strong">{{ i.unitPriceCents !== null ? cur.line(i.unitPriceCents, i.quantity) : '–' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <ul v-else class="grid">
      <ItemCard v-for="i in visible" :key="i.key" :item="i" :rates="rates" />
    </ul>

    <div v-if="visible.length < sorted.length" class="more">
      <button type="button" class="btn secondary" @click="limit += PAGE_SIZE">{{ t('items.showMore') }}</button>
    </div>
  </section>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
}
.search { flex: 1 1 200px; }
.search .control { width: 100%; }
.sort { display: flex; gap: var(--space-1); flex: 0 1 auto; min-width: 0; }
.sort select { min-width: 0; max-width: 100%; }
.dir { width: 36px; padding-inline: 0; cursor: pointer; }
.toggle { display: flex; }
.toggle .control { cursor: pointer; border-radius: 0; }
.toggle .control:first-child { border-radius: var(--radius-sm) 0 0 var(--radius-sm); }
.toggle .control:last-child { border-radius: 0 var(--radius-sm) var(--radius-sm) 0; border-left: 0; }
.toggle .control.on { background: var(--accent-soft); border-color: var(--accent); color: var(--ink); }
.toggle .control.on + .control { border-left: 1px solid var(--border-strong); }
.count { margin: var(--space-3) 0; font-size: var(--text-sm); }
.empty { color: var(--ink-2); padding: var(--space-6) 0; text-align: center; overflow-wrap: anywhere; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: var(--space-2) var(--space-2); border-top: 1px solid var(--border); text-align: left; vertical-align: middle; }
thead th { border-top: 0; border-bottom: 1px solid var(--border-strong); font-size: var(--text-xs); text-transform: uppercase; letter-spacing: var(--tracking-wide); color: var(--muted); font-weight: var(--weight-semibold); }
.th { all: unset; cursor: pointer; padding: var(--space-1) 0; }
.th:hover { color: var(--ink); }
.th:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.strong { font-weight: var(--weight-semibold); }
.item-cell { display: flex; align-items: center; gap: var(--space-3); min-width: 0; }
.rarity { width: 3px; align-self: stretch; border-radius: 2px; flex-shrink: 0; }
.names { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; }
.name { font-weight: var(--weight-medium); overflow-wrap: anywhere; }
.type { font-size: var(--text-xs); color: var(--muted); overflow-wrap: anywhere; }

.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--space-3);
}
.more { display: flex; justify-content: center; margin-top: var(--space-4); }

@media (max-width: 560px) {
  .hide-sm { display: none; }
  .toggle { flex: 1 1 100%; }
  .toggle .control { flex: 1; }
  .sort { flex: 1 1 100%; }
  .sort select { flex: 1; }
}
</style>

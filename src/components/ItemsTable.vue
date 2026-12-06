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
        <span class="glass" aria-hidden="true" />
        <label for="item-search" class="sr-only">{{ t('items.search') }}</label>
        <input id="item-search" v-model="query" class="control" type="search" :placeholder="t('items.searchPlaceholder')" autocomplete="off" />
      </div>
      <div class="sort">
        <label for="sort-key" class="sr-only">{{ t('items.sortBy') }}</label>
        <span class="select sort-select">
          <select id="sort-key" class="control" :value="sortKey" @change="sortKey = ($event.target as HTMLSelectElement).value as SortKey">
            <option v-for="k in SORT_KEYS" :key="k" :value="k">{{ t('items.sortBy') }}: {{ t(`items.sort.${k}`) }}</option>
          </select>
        </span>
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
    <p class="count" aria-live="polite">{{ countLabel }}</p>

    <p v-if="sorted.length === 0 && query.trim()" class="empty">{{ t('items.noMatch', { q: query.trim() }) }}</p>

    <div v-else-if="view === 'table'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col" :aria-sort="ariaSort('name')">
              <button type="button" class="th" @click="setSort('name')">{{ t('items.colItem') }} <span aria-hidden="true">{{ arrow('name') }}</span></button>
            </th>
            <th scope="col" class="num hide-sm" :aria-sort="ariaSort('quantity')">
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
                <span v-if="i.quantity > 1" class="qty-inline show-sm"><span class="sr-only">{{ t('items.quantity') }}: </span>×{{ nf.format(i.quantity) }}</span>
                <StatusBadge :status="i.priceStatus" class="badge" />
              </div>
            </td>
            <td class="num qty hide-sm" :class="{ multi: i.quantity > 1 }">{{ nf.format(i.quantity) }}</td>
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
.items { padding: var(--space-5); }
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
}
.search { position: relative; flex: 1 1 220px; }
.search .control { width: 100%; padding-left: calc(var(--space-3) + 22px); }
.glass {
  position: absolute;
  left: var(--space-3);
  top: 50%;
  width: 12px;
  height: 12px;
  margin-top: -8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  pointer-events: none;
}
.glass::after {
  content: '';
  position: absolute;
  right: -5px;
  bottom: -4px;
  width: 6px;
  height: 1.5px;
  background: var(--muted);
  transform: rotate(45deg);
}
.sort { display: flex; gap: var(--space-1); flex: 0 1 auto; min-width: 0; }
.sort-select { min-width: 0; max-width: 100%; }
.dir {
  width: var(--tap);
  padding-inline: 0;
  cursor: pointer;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--ink-2);
}
.dir:hover { color: var(--accent); }
.toggle {
  display: flex;
  border: 1px solid var(--border-control);
  border-radius: var(--radius-sm);
  background: var(--field);
  overflow: hidden;
}
.toggle .control {
  min-height: var(--tap);
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--muted);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
  padding-inline: var(--space-4);
}
.toggle .control:hover:not(.on) { color: var(--ink); background: var(--surface-2); }
.toggle .control.on { background: var(--surface-3); color: var(--ink); box-shadow: inset 0 -2px 0 var(--accent); }
.count {
  margin: var(--space-4) 0 var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-wide);
  color: var(--muted);
}
.empty { color: var(--ink-2); padding: var(--space-8) 0; text-align: center; overflow-wrap: anywhere; }

.table-wrap { overflow-x: auto; margin-inline: calc(var(--space-2) * -1); }
table { width: 100%; border-collapse: collapse; }
th, td { padding: var(--space-3) var(--space-2); border-top: 1px solid var(--border); text-align: left; vertical-align: middle; }
thead th {
  border-top: 0;
  border-bottom: 1px solid var(--border-strong);
  padding-block: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--muted);
  font-weight: var(--weight-semibold);
}
th[aria-sort='ascending'], th[aria-sort='descending'] { color: var(--accent); }
.th {
  all: unset;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--tap);
  cursor: pointer;
  transition: color var(--duration-fast);
}
.th:hover { color: var(--ink); }
.th:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; border-radius: var(--radius-xs); }
tbody tr { transition: background var(--duration-fast); }
tbody tr:hover { background: var(--surface-2); }
.num {
  text-align: right;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--ink-2);
}
thead .num { font-size: var(--text-2xs); }
.qty { color: var(--muted); }
.show-sm { display: none; }
.qty-inline {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--accent);
}
.qty.multi { color: var(--accent); }
.strong { font-weight: var(--weight-semibold); color: var(--ink); }
.item-cell { display: flex; align-items: center; gap: var(--space-3); min-width: 0; }
.rarity { width: 3px; align-self: stretch; border-radius: 2px; flex-shrink: 0; background: var(--border); }
.names { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
.name { font-weight: var(--weight-medium); color: var(--ink); overflow-wrap: anywhere; line-height: var(--leading-snug); }
.type { font-size: var(--text-xs); color: var(--muted); overflow-wrap: anywhere; }

.grid {
  list-style: none;
  margin: var(--space-2) 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
  gap: var(--space-3);
}
.more { display: flex; justify-content: center; margin-top: var(--space-5); }

@media (max-width: 560px) {
  .hide-sm { display: none; }
  .items { padding: var(--space-4); }
  .table-wrap { margin-inline: 0; }
  th, td { padding-inline: var(--space-1); }
  .item-cell { gap: var(--space-2); }
  .show-sm { display: inline-block; }
  .item-cell :deep(.icon) { width: 28px; height: 28px; }
  .num { font-size: var(--text-xs); padding-left: var(--space-3); }
  .toggle { flex: 1 1 100%; }
  .toggle .control { flex: 1; }
  .sort { flex: 1 1 100%; }
  .sort-select { flex: 1; }
}
</style>

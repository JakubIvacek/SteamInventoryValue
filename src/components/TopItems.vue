<script setup lang="ts">
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { lineEur } from '../composables/useInventory'
import ItemIcon from './ItemIcon.vue'

const props = defineProps<{ items: InventoryItem[]; rates: InventoryResponse['fx']['rates'] }>()
const { t } = useAppLocale()
const cur = useCurrency(() => props.rates)
</script>

<template>
  <section class="top card" :aria-labelledby="'top-title'">
    <h2 id="top-title" class="card-title">{{ t('top.title') }}</h2>
    <p v-if="items.length === 0" class="muted">{{ t('top.empty') }}</p>
    <ol v-else>
      <li v-for="(i, idx) in items" :key="i.key" :class="{ lead: idx === 0 }">
        <span class="rank" :aria-label="t('top.rank', { n: idx + 1 })">{{ String(idx + 1).padStart(2, '0') }}</span>
        <ItemIcon :icon="i.iconUrl" :size="idx === 0 ? 48 : 36" />
        <span class="name">
          {{ i.name }}
          <span v-if="i.quantity > 1" class="qty">×{{ i.quantity }}</span>
        </span>
        <span class="value">{{ cur.total(lineEur(i) ?? 0) }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.top { padding: var(--space-5) var(--space-5) var(--space-3); }
h2 { margin-bottom: var(--space-4); }
ol { list-style: none; margin: 0; padding: 0; }
li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-2);
  margin-inline: calc(var(--space-2) * -1);
  border-top: 1px solid var(--border);
  border-radius: var(--radius-sm);
  transition: background var(--duration-fast);
}
li:first-child { border-top: 0; }
li:hover { background: var(--surface-2); }
li:hover + li { border-top-color: transparent; }
.rank {
  width: 2ch;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.name { flex: 1; min-width: 0; font-size: var(--text-sm); color: var(--ink-2); overflow-wrap: anywhere; line-height: var(--leading-snug); }
.qty {
  display: inline-block;
  margin-left: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--accent);
}
.value {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--ink);
}
li.lead .rank { color: var(--accent); }
li.lead .name { color: var(--ink); font-size: var(--text-base); font-weight: var(--weight-medium); }
li.lead .value { font-size: var(--text-md); color: var(--accent); }
@media (max-width: 480px) {
  li.lead .value { font-size: var(--text-sm); }
  li.lead .name { font-size: var(--text-sm); }
}
</style>

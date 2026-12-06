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
    <h2 id="top-title">{{ t('top.title') }}</h2>
    <p v-if="items.length === 0" class="muted">{{ t('top.empty') }}</p>
    <ol v-else>
      <li v-for="(i, idx) in items" :key="i.key">
        <span class="rank" :aria-label="t('top.rank', { n: idx + 1 })">{{ idx + 1 }}</span>
        <ItemIcon :icon="i.iconUrl" :size="36" />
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
h2 { font-size: var(--text-md); margin-bottom: var(--space-3); }
ol { list-style: none; margin: 0; padding: 0; }
li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  border-top: 1px solid var(--border);
}
li:first-child { border-top: 0; }
.rank { width: 1.4em; text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; flex-shrink: 0; }
.name { flex: 1; min-width: 0; font-size: var(--text-sm); overflow-wrap: anywhere; }
.qty { color: var(--accent); margin-left: var(--space-1); }
.value { font-weight: var(--weight-semibold); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>

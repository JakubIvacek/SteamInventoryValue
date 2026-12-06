<script setup lang="ts">
import { computed } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { safeColor } from '../utils/safe'
import ItemIcon from './ItemIcon.vue'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{ item: InventoryItem; rates: InventoryResponse['fx']['rates'] }>()
const { t } = useAppLocale()
const cur = useCurrency(() => props.rates)
const color = computed(() => safeColor(props.item.nameColor))
const hasValue = computed(() => props.item.unitPriceCents !== null)
</script>

<template>
  <li class="cell" :style="color ? { '--rarity': color } : undefined">
    <div class="art">
      <ItemIcon :icon="item.iconUrl" :size="64" />
    </div>
    <p class="name" :title="item.name">{{ item.name }}</p>
    <p class="type">{{ item.type }}</p>
    <div class="badges">
      <StatusBadge :status="item.priceStatus" />
    </div>
    <div class="nums">
      <span v-if="item.quantity > 1" class="qty" :aria-label="`${t('items.quantity')}: ${item.quantity}`">×{{ item.quantity }}</span>
      <span class="price">
        <template v-if="hasValue">
          <strong>{{ cur.line(item.unitPriceCents!, item.quantity) }}</strong>
          <small v-if="item.quantity > 1">{{ cur.unit(item.unitPriceCents!) }} {{ t('items.each') }}</small>
        </template>
        <span v-else class="muted">–</span>
      </span>
    </div>
  </li>
</template>

<style scoped>
.cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
  padding: var(--space-3);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  min-width: 0;
  overflow: hidden;
  transition: transform var(--duration-normal) var(--ease-out), border-color var(--duration-fast), box-shadow var(--duration-normal);
}
.cell::before {
  /* rarity rule along the top edge */
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: var(--rarity, var(--border-strong));
}
.cell:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}
.art {
  display: grid;
  place-items: center;
  width: 100%;
  padding: var(--space-2) 0;
  margin-bottom: var(--space-1);
  border-radius: var(--radius-sm);
  background: radial-gradient(closest-side, var(--surface-3), transparent);
}
.name {
  margin: var(--space-1) 0 0;
  font-weight: var(--weight-semibold);
  font-size: var(--text-sm);
  line-height: 1.3;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.type {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
  overflow-wrap: anywhere;
}
.badges { min-height: 1px; }
.nums {
  margin-top: auto;
  padding-top: var(--space-3);
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-2);
  border-top: 1px dotted var(--border-strong);
}
.qty {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.price {
  margin-left: auto;
  text-align: right;
  display: flex;
  flex-direction: column;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
.price strong { font-weight: var(--weight-semibold); }
.price small { color: var(--muted); font-size: var(--text-2xs); }
</style>

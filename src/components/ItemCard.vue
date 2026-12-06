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
  <li class="cell" :style="color ? { borderTopColor: color } : undefined">
    <ItemIcon :icon="item.iconUrl" :size="64" />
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
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
  padding: var(--space-3);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-top: 3px solid var(--border-strong);
  border-radius: var(--radius-md);
  min-width: 0;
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
  padding-top: var(--space-2);
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-2);
}
.qty {
  font-weight: var(--weight-semibold);
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.price { margin-left: auto; text-align: right; display: flex; flex-direction: column; font-variant-numeric: tabular-nums; }
.price small { color: var(--muted); font-size: var(--text-xs); }
</style>

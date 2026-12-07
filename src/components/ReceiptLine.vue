<script setup lang="ts">
import { computed } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { nameParts } from '../utils/itemName'
import ItemIcon from './ItemIcon.vue'

const props = defineProps<{ item: InventoryItem; rates: InventoryResponse['fx']['rates']; highlight?: boolean }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.rates)
const nf = computed(() => new Intl.NumberFormat(intlLocale.value))
const parts = computed(() => nameParts(props.item))
</script>

<template>
  <li class="line">
    <ItemIcon :icon="item.iconUrl" mono />
    <div class="body">
      <div class="top" :class="{ hi: highlight }">
        <span class="qty mono"><span class="sr-only">{{ t('items.quantity') }}: </span>{{ nf.format(item.quantity) }}</span>
        <span class="name">{{ parts.base }}</span>
        <span class="lead" aria-hidden="true" />
        <span class="total mono">{{ item.unitPriceCents !== null ? cur.line(item.unitPriceCents, item.quantity) : '–' }}</span>
      </div>
      <div class="sub">
        <template v-if="parts.wear">{{ parts.wear }}</template>
        <template v-if="item.quantity > 1 && item.unitPriceCents !== null">
          <template v-if="parts.wear"> · </template>{{ nf.format(item.quantity) }} × {{ cur.unit(item.unitPriceCents) }}
        </template>
        <template v-if="item.priceStatus === 'approx' || item.priceStatus === 'on_hold'">
          <template v-if="parts.wear || item.quantity > 1"> · </template>
          <span :class="item.priceStatus === 'approx' ? 'approx' : 'hold'" :title="t(`items.statusHint.${item.priceStatus}`)">{{
            item.priceStatus === 'approx' ? '≈ ' : ''
          }}{{ t(`items.status.${item.priceStatus}`) }}</span>
        </template>
      </div>
    </div>
  </li>
</template>

<style scoped>
.line { display: flex; gap: 12px; align-items: center; }
.body { flex: 1; min-width: 0; }
.top { display: flex; align-items: baseline; gap: 10px; font-size: var(--text-md); }
.qty { flex: none; width: 26px; font-weight: 500; font-size: var(--text-body); }
.name { min-width: 0; overflow-wrap: anywhere; }
.total { flex: none; font-weight: 500; font-size: 16px; }
.hi .name, .hi .total { font-weight: 600; }
.sub { padding-left: 36px; font-size: 14px; color: var(--ink-2); min-height: 1.4em; }
.approx { color: var(--stamp); font-weight: 600; }
.hold { color: var(--ink); font-weight: 600; }
@media (max-width: 559px) {
  .top { gap: 8px; font-size: var(--text-body); }
  .qty { display: none; }
  .sub { padding-left: 0; font-size: 13px; }
}
</style>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { GameConfig } from '../../shared/games.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import type { InventoryResponse } from '../../shared/apiTypes.js'
import Receipt from './Receipt.vue'
import ReceiptTotal from './ReceiptTotal.vue'

const props = defineProps<{ game: GameConfig | undefined; others: GameConfig[]; steamid: string; rates: InventoryResponse['fx']['rates'] }>()
const { t } = useAppLocale()
const cur = useCurrency(() => props.rates)
</script>

<template>
  <Receipt class="empty">
    <p class="caption">{{ t('receipt.inventory') }} · {{ game?.label }}</p>
    <h2>{{ t('inventory.empty.title', { game: game?.label ?? '' }) }}</h2>
    <p class="body">{{ t('inventory.empty.body') }}</p>
    <ul class="links">
      <li v-for="g in others" :key="g.appid">
        <RouterLink :to="{ name: 'inventory', params: { steamid, appid: g.appid } }"><span>{{ g.label }}</span><span aria-hidden="true">→</span></RouterLink>
      </li>
    </ul>
    <ReceiptTotal :figure="cur.total(0)" :currency="cur.currency.value" compact />
  </Receipt>
</template>

<style scoped>
.empty { max-width: 480px; margin-inline: auto; }
.empty :deep(.paper) { display: flex; flex-direction: column; gap: 12px; }
h2 { font-size: var(--text-lg); }
.body { margin: 0; font-size: var(--text-body); color: var(--ink-2); }
.links { list-style: none; margin: 0; padding: 0; }
.links li { border-bottom: 1px dotted var(--rule-dot); }
.links li:last-child { border-bottom: 0; }
.links a { display: flex; justify-content: space-between; align-items: center; min-height: var(--tap); text-decoration: none; font-size: var(--text-md); }
</style>

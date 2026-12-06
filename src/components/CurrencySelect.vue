<script setup lang="ts">
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { CURRENCIES, type Currency } from '../utils/money'

const props = defineProps<{ rates: InventoryResponse['fx']['rates'] }>()
const { t } = useAppLocale()
const cur = useCurrency(() => props.rates)
</script>

<template>
  <label class="currency select">
    <span class="sr-only">{{ t('currency.label') }}</span>
    <select
      class="control"
      :value="cur.currency.value"
      :disabled="!cur.enabled.value"
      :title="cur.enabled.value ? undefined : t('currency.disabled')"
      @change="cur.setCurrency(($event.target as HTMLSelectElement).value as Currency)"
    >
      <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
    </select>
  </label>
</template>

<style scoped>
.currency .control {
  min-width: 96px;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-wide);
}
</style>

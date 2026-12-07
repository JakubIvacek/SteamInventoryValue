<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'
import Receipt from './Receipt.vue'
import ReceiptTotal from './ReceiptTotal.vue'

const { t } = useAppLocale()
const widths = [100, 80, 90, 60]
</script>

<template>
  <Receipt class="printing" role="status" :aria-label="t('inventory.loadingLabel')">
    <p class="caption">{{ t('receipt.printing') }}</p>
    <p class="note">{{ t('receipt.printingBody') }}</p>
    <div class="sk-lines" aria-hidden="true">
      <div v-for="(w, n) in widths" :key="n" class="sk-line">
        <span class="sk-thumb" />
        <span class="sk" :style="{ width: `${w}%`, animationDelay: `${n * 160}ms` }" />
      </div>
    </div>
    <div aria-hidden="true"><ReceiptTotal figure="€—.——" currency="EUR" muted compact /></div>
  </Receipt>
</template>

<style scoped>
.printing { max-width: 480px; margin-inline: auto; }
.printing :deep(.paper) { display: flex; flex-direction: column; gap: 12px; }
.note { margin: 0; font-size: var(--text-body); color: var(--ink-2); }
.sk-lines { display: flex; flex-direction: column; gap: 14px; margin: 6px 0 4px; }
.sk-line { display: flex; gap: 10px; align-items: center; }
.sk-thumb { width: 44px; height: 33px; flex: none; background: var(--paper-dim); }
.sk { flex: none; max-width: calc(100% - 54px); height: 12px; background: repeating-linear-gradient(90deg, var(--rule) 0 6px, transparent 6px 10px); animation: pulse 1.4s ease-in-out infinite; }
</style>

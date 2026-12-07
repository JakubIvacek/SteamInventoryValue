<script setup lang="ts">
import { computed } from 'vue'
import { useAppLocale } from '../composables/useAppLocale'

/** TOTAL row: double rule, big mono figure, optional decorative stamp. `figure` is the formatted amount. */
const props = defineProps<{ figure: string; currency: string; stamp?: string; muted?: boolean; compact?: boolean }>()
const { t, intlLocale } = useAppLocale()

// Split the minor units so they can sit smaller; the text content stays the full formatted amount.
const parts = computed(() => {
  const dec = new Intl.NumberFormat(intlLocale.value, { style: 'currency', currency: props.currency }).formatToParts(1.1).find((p) => p.type === 'decimal')?.value
  const cut = dec ? props.figure.lastIndexOf(dec) : -1
  return cut < 0 ? { major: props.figure, minor: '' } : { major: props.figure.slice(0, cut), minor: props.figure.slice(cut) }
})
</script>

<template>
  <div class="total" :class="{ compact, muted }">
    <b class="label">{{ t('receipt.total') }}</b>
    <span class="figure mono" data-testid="total">{{ parts.major }}<span class="minor">{{ parts.minor }}</span></span>
    <div v-if="stamp" class="stamp" aria-hidden="true">{{ stamp }}</div>
  </div>
</template>

<style scoped>
.total {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  border-top: 3px double var(--ink);
  padding-top: 16px;
}
.label { font-size: 20px; }
.figure { font-weight: 600; font-size: 56px; line-height: 1; letter-spacing: -0.03em; white-space: nowrap; }
.minor { font-size: 30px; }
.muted .figure { color: var(--rule-dot); }
.total .stamp { left: 96px; top: -6px; transform: rotate(-6deg); font-size: 22px; padding: 4px 12px; }
.compact { padding-top: 10px; align-items: baseline; }
.compact .label { font-size: var(--text-md); }
.compact .figure { font-size: 30px; }
@media (max-width: 559px) {
  .label { font-size: 16px; }
  .figure { font-size: 40px; }
  .minor { font-size: 22px; }
  .total .stamp { left: 56px; top: -4px; transform: rotate(-7deg); font-size: 15px; padding: 2px 8px; border-width: 2.5px; }
  .compact .figure { font-size: 30px; }
}
</style>

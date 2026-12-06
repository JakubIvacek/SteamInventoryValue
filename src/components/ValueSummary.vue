<script setup lang="ts">
import { computed } from 'vue'
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { timeAgo } from '../utils/format'

const props = defineProps<{ data: InventoryResponse }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.data.fx.rates)

const UNKNOWN_NOTE_RATIO = 0.2
const totals = computed(() => props.data.totals)
const unknownShare = computed(() => {
  const denom = totals.value.pricedCount + totals.value.unknownCount
  return denom === 0 ? 0 : totals.value.unknownCount / denom
})
const showUnknownNote = computed(() => unknownShare.value > UNKNOWN_NOTE_RATIO)
const updatedAgo = computed(() => (props.data.prices.updatedAt ? timeAgo(props.data.prices.updatedAt, intlLocale.value) : null))
const nf = computed(() => new Intl.NumberFormat(intlLocale.value))
const itemsLabel = computed(() => t('summary.items', { n: nf.value.format(totals.value.itemCount) }, totals.value.itemCount))

interface Stat {
  key: string
  label: string
  value: number
  tone?: string
}
const stats = computed<Stat[]>(() => {
  const x = totals.value
  const list: Stat[] = [
    { key: 'priced', label: t('summary.priced'), value: x.pricedCount, tone: 'ok' },
    { key: 'approx', label: t('summary.approx'), value: x.approxCount, tone: 'accent' },
    { key: 'onHold', label: t('summary.onHold'), value: x.onHoldCount, tone: 'warn' },
    { key: 'unknown', label: t('summary.unknown'), value: x.unknownCount },
    { key: 'notMarketable', label: t('summary.notMarketable'), value: x.notMarketableCount },
  ]
  return list
})
</script>

<template>
  <section class="summary card" :aria-label="t('summary.total')">
    <div class="top">
      <div>
        <p class="eyebrow">{{ t('summary.total') }}</p>
        <p class="total" data-testid="total">{{ cur.total(totals.valueCents) }}</p>
        <p class="sub">{{ t('summary.itemsLine', { items: itemsLabel, groups: nf.format(totals.groupCount) }) }}</p>
      </div>
      <dl class="stats">
        <div v-for="s in stats" :key="s.key" class="stat" :class="[s.tone, { zero: s.value === 0 }]">
          <dt>{{ s.label }}</dt>
          <dd>{{ nf.format(s.value) }}</dd>
        </div>
      </dl>
    </div>

    <p class="meta" :class="{ stale: data.prices.stale }">
      <template v-if="data.prices.source && updatedAgo">
        {{ t('summary.updated', { ago: updatedAgo }) }} · {{ t('summary.source') }}
      </template>
      <template v-else>{{ t('summary.unavailable') }}</template>
      <template v-if="data.prices.stale"> — {{ t('summary.stale') }}</template>
    </p>
    <p v-if="cur.currency.value !== 'EUR' && data.fx.date" class="meta">{{ t('summary.converted', { date: data.fx.date }) }}</p>
    <p v-if="showUnknownNote" class="meta note">{{ t('summary.unknownNote', { n: nf.format(totals.unknownCount) }) }}</p>

    <details class="about">
      <summary>{{ t('summary.aboutTitle') }}</summary>
      <ul>
        <li>{{ t('summary.about.source') }}</li>
        <li>{{ t('summary.about.approx') }}</li>
        <li>{{ t('summary.about.onHold') }}</li>
        <li>{{ t('summary.about.ignored') }}</li>
        <li>{{ t('summary.about.currency') }}</li>
        <li>{{ t('summary.about.excluded') }}</li>
      </ul>
    </details>
  </section>
</template>

<style scoped>
.top {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5) var(--space-8);
  justify-content: space-between;
}
.eyebrow {
  margin: 0;
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--muted);
}
.total {
  margin: var(--space-1) 0;
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  letter-spacing: var(--tracking-tight);
  line-height: 1.1;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.sub { margin: 0; color: var(--ink-2); }
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: var(--space-2);
  margin: 0;
  flex: 1 1 280px;
  min-width: 0;
  max-width: 560px;
}
.stat {
  padding: var(--space-2) var(--space-3);
  background: var(--surface-2);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--border-strong);
}
.stat.ok { border-left-color: var(--ok); }
.stat.accent { border-left-color: var(--accent); }
.stat.warn { border-left-color: var(--warn); }
.stat.zero dd { color: var(--muted); }
dt { font-size: var(--text-xs); color: var(--muted); }
dd { margin: 0; font-weight: var(--weight-semibold); font-variant-numeric: tabular-nums; }
.meta {
  margin: var(--space-4) 0 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.meta + .meta { margin-top: var(--space-1); }
.meta.stale { color: var(--warn); }
.meta.note { color: var(--ink-2); }
.about { margin-top: var(--space-4); font-size: var(--text-sm); color: var(--ink-2); }
.about summary { cursor: pointer; color: var(--accent); width: fit-content; }
.about ul { margin: var(--space-2) 0 0; padding-left: var(--space-5); }
.about li { margin-bottom: var(--space-1); }
</style>

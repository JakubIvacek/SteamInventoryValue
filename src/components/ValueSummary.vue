<script setup lang="ts">
import { computed } from 'vue'
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { timeAgo } from '../utils/format'
import { convertTotal, rateFor } from '../utils/money'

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
  tone: string
}
const stats = computed<Stat[]>(() => {
  const x = totals.value
  const list: Stat[] = [
    { key: 'priced', label: t('summary.priced'), value: x.pricedCount, tone: 'ok' },
    { key: 'approx', label: t('summary.approx'), value: x.approxCount, tone: 'accent' },
    { key: 'onHold', label: t('summary.onHold'), value: x.onHoldCount, tone: 'warn' },
    { key: 'unknown', label: t('summary.unknown'), value: x.unknownCount, tone: 'unknown' },
    { key: 'notMarketable', label: t('summary.notMarketable'), value: x.notMarketableCount, tone: 'none' },
  ]
  return list
})

// Composition strip: share of each status among all items (presentational; the numbers are in the list).
const statSum = computed(() => stats.value.reduce((n, s) => n + s.value, 0))
const strip = computed(() => stats.value.filter((s) => s.value > 0).map((s) => ({ ...s, share: s.value / (statSum.value || 1) })))

// Hero number split so the minor units can sit smaller and the separators can be tightened (a mono
// font gives a comma or a no-break space a full cell). The text content stays the full formatted amount.
type MoneyPart = { value: string; kind: 'num' | 'sep' | 'cur' }
const totalParts = computed(() => {
  const cents = convertTotal(totals.value.valueCents, rateFor(cur.currency.value, props.data.fx.rates) ?? 1)
  const parts = new Intl.NumberFormat(intlLocale.value, { style: 'currency', currency: cur.currency.value }).formatToParts(cents / 100)
  const kind = (p: Intl.NumberFormatPart): MoneyPart['kind'] =>
    p.type === 'integer' || p.type === 'fraction' ? 'num' : p.type === 'currency' ? 'cur' : 'sep'
  const mapped = parts.map((p) => ({ value: p.value, kind: kind(p) }))
  const cut = parts.findIndex((p) => p.type === 'decimal')
  return cut < 0 ? { major: mapped, minor: [] } : { major: mapped.slice(0, cut), minor: mapped.slice(cut) }
})
</script>

<template>
  <section class="summary card" :aria-label="t('summary.total')">
    <div class="top">
      <div class="hero">
        <p class="eyebrow">{{ t('summary.total') }}</p>
        <p class="total" data-testid="total">
          <span class="major"><span v-for="(p, i) in totalParts.major" :key="i" :class="p.kind">{{ p.value }}</span></span
          ><span class="minor"><span v-for="(p, i) in totalParts.minor" :key="i" :class="p.kind">{{ p.value }}</span></span>
        </p>
        <span class="underline" aria-hidden="true" />
        <p class="sub">{{ t('summary.itemsLine', { items: itemsLabel, groups: nf.format(totals.groupCount) }) }}</p>
      </div>
      <div class="side">
        <div class="strip" aria-hidden="true">
          <span v-for="s in strip" :key="s.key" :class="s.tone" :style="{ flexGrow: s.share }" />
        </div>
        <dl class="stats">
          <div v-for="(s, idx) in stats" :key="s.key" class="stat" :class="[s.tone, { zero: s.value === 0 }]" :style="{ '--i': idx }">
            <dt><span class="dot" aria-hidden="true" />{{ s.label }}</dt>
            <span class="lead" aria-hidden="true" />
            <dd>{{ nf.format(s.value) }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <div class="foot">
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
    </div>
  </section>
</template>

<style scoped>
.summary {
  padding: var(--space-6) var(--space-5) var(--space-5);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  background:
    radial-gradient(520px 260px at 0% 0%, var(--accent-soft), transparent 70%),
    var(--surface);
  overflow: hidden;
}
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-8) var(--space-12);
  justify-content: space-between;
}
.hero { flex: 1 1 320px; min-width: 0; }
.eyebrow { color: var(--accent); }

/* The hero number. Mono, huge, tight; minor units drop back. */
.total {
  margin: var(--space-3) 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-money);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-money);
  line-height: 1;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  animation: value-reveal var(--duration-reveal) var(--ease-out) both;
}
.sep { display: inline-block; margin-inline: -0.17em; }
.cur { margin-right: 0.04em; }
.minor .cur { margin-left: 0.08em; }
.minor {
  font-size: 0.5em;
  font-weight: var(--weight-medium);
  letter-spacing: -0.02em;
  color: var(--muted);
}
.underline {
  display: block;
  width: 72px;
  height: 3px;
  margin: var(--space-4) 0 var(--space-3);
  border-radius: 2px;
  background: var(--accent);
  transform-origin: left;
  animation: underline-in var(--duration-reveal) var(--ease-out) 200ms both;
}
@keyframes value-reveal {
  from { clip-path: inset(0 100% 0 0); opacity: 0.2; transform: translateY(6px); }
  to { clip-path: inset(0 0 0 0); opacity: 1; transform: none; }
}
@keyframes underline-in {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
.sub { margin: 0; color: var(--ink-2); font-size: var(--text-md); }

.side { flex: 1 1 300px; max-width: 440px; min-width: 0; }
.strip {
  display: flex;
  gap: 2px;
  height: 6px;
  margin-bottom: var(--space-3);
  border-radius: 3px;
  overflow: hidden;
}
.strip span { flex-basis: 0; min-width: 3px; background: var(--border-strong); }
.strip .ok { background: var(--ok); }
.strip .accent { background: var(--accent); }
.strip .warn { background: var(--warn); }
.strip .unknown { background: var(--muted); }

.stats { margin: 0; display: grid; }
.stat {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  font-size: var(--text-sm);
}
dt { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--ink-2); white-space: nowrap; }
.dot { width: 7px; height: 7px; border-radius: 2px; background: var(--border-strong); flex-shrink: 0; }
.ok .dot { background: var(--ok); }
.accent .dot { background: var(--accent); }
.warn .dot { background: var(--warn); }
.unknown .dot { background: var(--muted); }
.lead { flex: 1; min-width: var(--space-4); border-bottom: 1px dotted var(--border-strong); transform: translateY(-4px); }
dd {
  margin: 0;
  font-family: var(--font-mono);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.stat.zero dt, .stat.zero dd { color: var(--muted); }

.foot {
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--border);
}
.meta {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.meta + .meta { margin-top: var(--space-1); }
.meta.stale { color: var(--warn); }
.meta.note { color: var(--ink-2); }
.about { margin-top: var(--space-2); font-size: var(--text-sm); color: var(--ink-2); }
.about summary {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--tap);
  cursor: pointer;
  color: var(--accent);
  font-weight: var(--weight-medium);
  list-style: none;
}
.about summary::-webkit-details-marker { display: none; }
.about summary::before {
  content: '+';
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: 1px solid var(--accent-border);
  border-radius: var(--radius-xs);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 1;
  transition: transform var(--duration-normal) var(--ease-out);
}
.about[open] summary::before { content: '−'; }
.about summary:hover { color: var(--accent-hover); }
.about ul { margin: var(--space-1) 0 var(--space-2); padding-left: var(--space-5); max-width: 80ch; }
.about li { margin-bottom: var(--space-1); }
.about li::marker { color: var(--muted); }
@media (min-width: 640px) {
  .summary { padding: var(--space-8) var(--space-8) var(--space-6); }
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { InventoryItem, InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import { isValued } from '../composables/useInventory'
import { timeAgo } from '../utils/format'
import { convertLine, convertTotal, formatMoney, rateFor } from '../utils/money'
import { safeHttpsUrl } from '../utils/safe'
import GameTabs from './GameTabs.vue'
import NoticeBanner from './NoticeBanner.vue'
import Receipt from './Receipt.vue'
import ReceiptLine from './ReceiptLine.vue'
import ReceiptTotal from './ReceiptTotal.vue'

const SHARE_MIN_PCT = 20
const UNKNOWN_NOTE_RATIO = 0.2
const ABOUT_KEYS = ['source', 'approx', 'onHold', 'ignored', 'currency', 'excluded'] as const

const props = defineProps<{ data: InventoryResponse; top: InventoryItem[]; appid: number }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.data.fx.rates)
const nf = computed(() => new Intl.NumberFormat(intlLocale.value))

const totals = computed(() => props.data.totals)
const link = computed(() => safeHttpsUrl(props.data.profile.profileUrl))
const avatar = computed(() => safeHttpsUrl(props.data.profile.avatarUrl))
const avatarFailed = ref(false)
watch(avatar, () => { avatarFailed.value = false })
const initial = computed(() => ([...props.data.profile.personaName.trim()][0] ?? '?').toUpperCase())
const otherLines = computed(() => Math.max(totals.value.groupCount - props.top.length, 0))
// Fold = converted total minus the converted top lines, so the visible figures always add up.
const rate = computed(() => rateFor(cur.currency.value, props.data.fx.rates) ?? 1)
const foldCents = computed(() => {
  const topSum = props.top.reduce((n, i) => n + convertLine(i.unitPriceCents ?? 0, i.quantity, rate.value), 0)
  return convertTotal(totals.value.valueCents, rate.value) - topSum
})
const foldLabel = computed(() => (foldCents.value > 0 ? formatMoney(foldCents.value, cur.currency.value, intlLocale.value) : '—'))
const itemsLabel = computed(() => t('summary.items', { n: nf.value.format(totals.value.itemCount) }, totals.value.itemCount))

// Share of the total held by the single most valuable unit of any item, so "one item" is literally true for stacks too.
const sharePct = computed(() => {
  const total = totals.value.valueCents
  const best = props.data.items.reduce((m, i) => (isValued(i) && i.unitPriceCents !== null && i.unitPriceCents > m ? i.unitPriceCents : m), 0)
  if (best <= 0 || total <= 0) return null
  const frac = Math.min(best / total, 1)
  if (Math.round(frac * 100) < SHARE_MIN_PCT) return null
  return new Intl.NumberFormat(intlLocale.value, { style: 'percent', maximumFractionDigits: 0 }).format(frac)
})

const updatedAgo = computed(() => (props.data.prices.updatedAt ? timeAgo(props.data.prices.updatedAt, intlLocale.value) : null))
const staleAgo = computed(() => (props.data.staleInventory ? timeAgo(props.data.fetchedAt, intlLocale.value) : null))
const unknownShare = computed(() => {
  const denom = totals.value.pricedCount + totals.value.unknownCount
  return denom === 0 ? 0 : totals.value.unknownCount / denom
})
const truncated = computed(() => (props.data.truncated ? props.data.truncated : null))
const hasNotices = computed(
  () => !!truncated.value || !!staleAgo.value || props.data.prices.source === null || props.data.fx.rates === null || props.data.prices.stale || unknownShare.value > UNKNOWN_NOTE_RATIO,
)
</script>

<template>
  <Receipt tag="article" class="inv-receipt">
    <header class="head">
      <p class="caption cap">{{ t('receipt.inventory') }}</p>
      <img v-if="avatar && !avatarFailed" class="avatar" :src="avatar" alt="" width="64" height="64" referrerpolicy="no-referrer" @error="avatarFailed = true" />
      <span v-else class="avatar fallback" aria-hidden="true">{{ initial }}</span>
      <h1>{{ data.profile.personaName }}</h1>
      <p class="meta mono">
        {{ data.profile.steamid }}
        <template v-if="link"> · <a :href="link" target="_blank" rel="noopener noreferrer">{{ t('inventory.profileLink') }}<span aria-hidden="true"> ↗</span></a></template>
      </p>
    </header>

    <GameTabs :steamid="data.profile.steamid" :appid="appid" />

    <div v-if="hasNotices" class="notices">
      <NoticeBanner v-if="truncated" tone="warn">{{ t(`inventory.banners.${truncated}`) }}</NoticeBanner>
      <NoticeBanner v-if="staleAgo" tone="warn">{{ t('inventory.banners.stale', { ago: staleAgo }) }}</NoticeBanner>
      <NoticeBanner v-if="data.prices.source === null" tone="warn">{{ t('inventory.banners.noPrices') }}</NoticeBanner>
      <NoticeBanner v-else-if="data.prices.stale" tone="warn">{{ t('summary.stale') }}</NoticeBanner>
      <NoticeBanner v-if="data.fx.rates === null">{{ t('inventory.banners.noFx') }}</NoticeBanner>
      <NoticeBanner v-if="unknownShare > UNKNOWN_NOTE_RATIO">{{ t('summary.unknownNote', { n: nf.format(totals.unknownCount) }, totals.unknownCount) }}</NoticeBanner>
    </div>

    <div class="cols mono"><span>{{ t('receipt.top', { n: top.length }) }}</span><span>{{ cur.currency.value }}</span></div>
    <ol class="lines">
      <ReceiptLine v-for="(i, idx) in top" :key="i.key" :item="i" :rates="data.fx.rates" :highlight="idx === 0" />
    </ol>

    <div v-if="otherLines > 0" class="fold">
      <div class="fold-row">
        <span class="dots mono" aria-hidden="true">···</span>
        <span>{{ t('receipt.otherLines', { n: nf.format(otherLines) }, otherLines) }}</span>
        <span class="lead" aria-hidden="true" />
        <span class="mono sum">{{ foldLabel }}</span>
      </div>
      <a class="full" href="#all">{{ t('receipt.fullList') }} ↓</a>
    </div>

    <p class="stats mono">
      <span>{{ t('summary.itemsLine', { items: itemsLabel, groups: nf.format(totals.groupCount) }) }}</span>
      <span>{{ t('receipt.priced', { n: nf.format(totals.pricedCount) }) }}</span>
    </p>

    <ReceiptTotal :figure="cur.total(totals.valueCents)" :currency="cur.currency.value" :stamp="top.length ? t('receipt.stamp') : undefined" />
    <p v-if="sharePct !== null" class="share">{{ t('receipt.share', { pct: sharePct }) }}</p>

    <p class="source mono">
      <template v-if="data.prices.source && updatedAgo">{{ t('receipt.source', { ago: updatedAgo }) }}</template>
      <template v-else>{{ t('summary.unavailable') }}</template>
      <template v-if="cur.currency.value !== 'EUR' && data.fx.date"><br />{{ t('summary.converted', { date: data.fx.date }) }}</template>
    </p>

    <details class="about">
      <summary>{{ t('summary.aboutTitle') }}</summary>
      <ul>
        <li v-for="k in ABOUT_KEYS" :key="k">{{ t(`summary.about.${k}`) }}</li>
      </ul>
    </details>
  </Receipt>
</template>

<style scoped>
.inv-receipt :deep(.paper) { padding: 28px 36px 36px; }
.head { text-align: center; border-bottom: 1.5px solid var(--ink); padding-bottom: 18px; }
.cap { padding-bottom: 0; border: 0; }
.avatar { display: block; width: 64px; height: 64px; margin: 14px auto 0; border: 1.5px solid var(--ink); background: var(--paper); filter: grayscale(1) contrast(1.05); mix-blend-mode: multiply; transition: filter 0.15s; }
.avatar:hover { filter: none; mix-blend-mode: normal; }
.avatar.fallback { display: flex; align-items: center; justify-content: center; box-sizing: border-box; font: 600 28px var(--font-mono); color: var(--ink); filter: none; mix-blend-mode: normal; }
@media (prefers-reduced-motion: reduce) { .avatar { transition: none; } }
h1 { margin: 10px 0 4px; font-size: var(--text-2xl); letter-spacing: -0.01em; overflow-wrap: anywhere; }
.meta { margin: 0; font-size: var(--text-sm); color: var(--ink-2); overflow-wrap: anywhere; }
.meta a { color: var(--ink-2); }
.notices { display: grid; gap: 8px; margin-bottom: 18px; }
.cols { display: flex; justify-content: space-between; padding-bottom: 8px; border-bottom: 1px solid var(--rule); font-size: var(--text-xs); font-weight: 500; color: var(--ink-2); }
.lines { list-style: none; margin: 0; padding: 10px 0 0; display: flex; flex-direction: column; gap: 12px; }
.fold { margin-top: 14px; padding-top: 12px; border-top: 1.5px dashed var(--rule-dash); }
.fold-row { display: flex; align-items: baseline; gap: 10px; font-size: var(--text-md); }
.dots { font-size: var(--text-body); }
.sum { font-weight: 500; font-size: 16px; }
.full { display: inline-flex; align-items: center; min-height: var(--tap); margin-left: 30px; font-size: 14px; color: var(--ink-2); }
.stats { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; margin: 10px 0 14px; font-size: 14px; color: var(--ink-2); }
.share { margin: 14px 0 0; font-size: 16px; text-align: right; }
.about { margin-top: 10px; font-size: var(--text-sm); color: var(--ink-2); }
.about summary { display: flex; align-items: center; justify-content: center; min-height: var(--tap); cursor: pointer; text-decoration: underline; text-underline-offset: 0.18em; }
.about ul { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
.source { margin: 18px 0 0; text-align: center; font-size: var(--text-sm); line-height: 1.6; color: var(--ink-2); }
@media (max-width: 559px) {
  .inv-receipt :deep(.paper) { padding: 20px 18px 24px; }
  h1 { font-size: var(--text-xl); margin-top: 8px; }
  .head { padding-bottom: 14px; }
  .cols { font-size: var(--text-2xs); }
  .lines { gap: 10px; }
  .fold-row { font-size: var(--text-body); }
  .full { margin-left: 0; }
  .share { font-size: var(--text-body); margin-top: 10px; }
  .source { font-size: var(--text-2xs); margin-top: 14px; }
}
</style>

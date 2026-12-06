<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArcElement, Chart, DoughnutController, Tooltip } from 'chart.js'
import type { InventoryResponse } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useCurrency } from '../composables/useCurrency'
import type { ValueSlice } from '../composables/useInventory'
import { cssVar } from '../utils/theme'

Chart.register(DoughnutController, ArcElement, Tooltip)

const props = defineProps<{ slices: ValueSlice[]; rates: InventoryResponse['fx']['rates'] }>()
const { t, intlLocale } = useAppLocale()
const cur = useCurrency(() => props.rates)

const canvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart<'doughnut'> | null = null

const label = (s: ValueSlice) => (s.isOther ? t('chart.other') : s.name)
const total = computed(() => props.slices.reduce((sum, s) => sum + s.eurCents, 0))
const pct = (s: ValueSlice) =>
  new Intl.NumberFormat(intlLocale.value, { style: 'percent', maximumFractionDigits: 1 }).format(total.value ? s.eurCents / total.value : 0)
const colorFor = (s: ValueSlice, idx: number) => cssVar(s.isOther ? '--chart-other' : `--chart-${(idx % 10) + 1}`)
const colors = computed(() => props.slices.map((s, i) => colorFor(s, i)))

function build() {
  return {
    labels: props.slices.map(label),
    datasets: [
      {
        data: props.slices.map((s) => s.eurCents), // EUR: ranking is rate-independent
        backgroundColor: colors.value,
        borderColor: cssVar('--surface'),
        borderWidth: 2,
      },
    ],
  }
}

function render() {
  chart?.destroy() // its canvas is gone (v-else) when slices went empty, so always drop it first
  chart = null
  if (!canvas.value || props.slices.length === 0) return
  chart = new Chart(canvas.value, {
    type: 'doughnut',
    data: build(),
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: cssVar('--surface-3'),
          titleColor: cssVar('--ink'),
          bodyColor: cssVar('--ink-2'),
          borderColor: cssVar('--border-strong'),
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` ${cur.total(ctx.parsed)} (${pct(props.slices[ctx.dataIndex]!)})`,
          },
        },
      },
    },
  })
}

onMounted(render)
// Slices / locale / currency change the labels and tooltip text; rebuild is cheap (<= 11 arcs).
// flush: 'post' so the v-else canvas exists (or is gone) by the time we draw.
watch([() => props.slices, intlLocale, () => cur.currency.value], render, { flush: 'post' })
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <section class="share card" aria-labelledby="share-title">
    <h2 id="share-title">{{ t('chart.title') }}</h2>
    <p v-if="slices.length === 0" class="muted">{{ t('chart.empty') }}</p>
    <div v-else class="body">
      <div class="canvas-box">
        <canvas ref="canvas" role="img" :aria-label="t('chart.ariaLabel')" />
      </div>
      <ul class="legend">
        <li v-for="(s, idx) in slices" :key="s.key">
          <span class="swatch" :style="{ background: colors[idx] }" aria-hidden="true" />
          <span class="lname">{{ label(s) }}</span>
          <span class="pct">{{ pct(s) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
h2 { font-size: var(--text-md); margin-bottom: var(--space-3); }
.body { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4); }
.canvas-box { position: relative; width: 190px; height: 190px; flex: 0 0 auto; margin-inline: auto; }
.legend { list-style: none; margin: 0; padding: 0; flex: 1 1 200px; min-width: 0; }
.legend li { display: flex; align-items: center; gap: var(--space-2); padding: 3px 0; font-size: var(--text-sm); }
.swatch { width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0; }
.lname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pct { color: var(--ink-2); font-variant-numeric: tabular-nums; }
</style>

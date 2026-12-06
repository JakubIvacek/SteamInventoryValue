<script setup lang="ts">
import { computed } from 'vue'
import type { PriceStatus } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'

const props = defineProps<{ status: PriceStatus }>()
const { t } = useAppLocale()
// "priced" needs no badge.
const visible = computed(() => props.status !== 'priced')
</script>

<template>
  <span v-if="visible" class="badge" :class="status" :title="t(`items.statusHint.${status}`)">
    {{ t(`items.status.${status}`) }}<span class="sr-only">. {{ t(`items.statusHint.${status}`) }}</span>
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 6px 1px 5px;
  border-radius: var(--radius-xs);
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-wide);
  line-height: 1.6;
  white-space: nowrap;
  border: 1px solid transparent;
  cursor: help;
}
.badge::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 1px;
  background: currentColor;
}
.approx { color: var(--accent); background: var(--accent-soft); border-color: var(--accent-border); }
.on_hold { color: var(--warn); background: var(--warn-soft); border-color: var(--warn-border); }
.unknown { color: var(--ink-2); background: var(--surface-3); border-color: var(--border-strong); }
.not_marketable { color: var(--muted); background: transparent; border-color: var(--border-strong); }
.not_marketable::before { background: transparent; border: 1px solid currentColor; }
</style>

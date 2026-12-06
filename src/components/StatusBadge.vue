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
  display: inline-block;
  padding: 1px var(--space-2);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-wide);
  white-space: nowrap;
  border: 1px solid transparent;
  cursor: help;
}
.approx { color: var(--accent); background: var(--accent-soft); }
.on_hold { color: var(--warn); background: var(--warn-soft); }
.unknown { color: var(--ink-2); background: var(--surface-3); }
.not_marketable { color: var(--muted); background: transparent; border-color: var(--border-strong); }
</style>

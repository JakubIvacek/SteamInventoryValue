<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'info' | 'warn' }>(), { tone: 'info' })
</script>

<template>
  <div class="banner" :class="tone" role="status">
    <span class="mark" aria-hidden="true">{{ tone === 'warn' ? '!' : 'i' }}</span>
    <p class="text"><slot /></p>
  </div>
</template>

<style scoped>
.banner {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  border-left-width: 3px;
  background: var(--surface);
  color: var(--ink-2);
  font-size: var(--text-sm);
  animation: rise var(--duration-slow) var(--ease-out) both;
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: var(--radius-xs);
  background: var(--surface-3);
  color: var(--ink-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}
.text { margin: 1px 0 0; }
.warn {
  border-color: var(--warn-border);
  border-left-color: var(--warn);
  background: var(--warn-soft);
  color: var(--ink);
}
.warn .mark { background: var(--warn); color: var(--accent-ink); }
</style>

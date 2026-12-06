<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'info' | 'warn' }>(), { tone: 'info' })
</script>

<template>
  <div class="banner" :class="tone" role="status">
    <slot />
  </div>
</template>

<style scoped>
.banner {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: var(--text-sm);
}
.warn {
  border-color: rgba(227, 179, 65, 0.4);
  background: var(--warn-soft);
  color: var(--ink);
}
</style>

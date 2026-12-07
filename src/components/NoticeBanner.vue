<script setup lang="ts">
/** Warning = solid rule box, info = dashed. Lives inside the receipt above the lines. */
withDefaults(defineProps<{ tone?: 'info' | 'warn' }>(), { tone: 'info' })
</script>

<template>
  <div class="banner" :class="tone" role="status">
    <slot />
  </div>
</template>

<style scoped>
.banner { padding: 10px 12px; font-size: var(--text-body); border: 1.5px dashed var(--rule-dash); color: var(--ink-2); }
.warn { border: 1.5px solid var(--ink); color: var(--ink); }
</style>

<script setup lang="ts">
/** One skeleton block: shape by variant, size by the content it stands in for. */
withDefaults(
  defineProps<{
    variant?: 'row' | 'line' | 'avatar' | 'block'
    height?: string
    width?: string
  }>(),
  { variant: 'row' },
)
</script>

<template>
  <div class="skeleton" :class="variant" :style="{ height, width }" />
</template>

<style scoped>
.row {
  height: 52px;
  border-radius: var(--radius-sm);
}

.line {
  height: 20px;
  width: 60%;
  border-radius: var(--radius-xs);
}

.avatar {
  width: 72px;
  height: 72px;
  border-radius: calc(var(--radius-lg) + 3px);
  flex-shrink: 0;
}

.block {
  height: 100%;
  border-radius: var(--radius-lg);
}
</style>

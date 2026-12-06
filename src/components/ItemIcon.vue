<script setup lang="ts">
import { computed } from 'vue'
import { steamIconUrl } from '../utils/steamImage'

const props = withDefaults(defineProps<{ icon: string; size?: number }>(), { size: 40 })
const src = computed(() => steamIconUrl(props.icon, props.size >= 64 ? 128 : 64))
</script>

<template>
  <img
    v-if="src"
    class="icon"
    :src="src"
    alt=""
    loading="lazy"
    decoding="async"
    referrerpolicy="no-referrer"
    :width="size"
    :height="size"
    :style="{ '--icon-size': size + 'px' }"
  />
  <span v-else class="icon placeholder" aria-hidden="true" :style="{ '--icon-size': size + 'px' }" />
</template>

<style scoped>
.icon {
  width: var(--icon-size);
  height: var(--icon-size);
  flex-shrink: 0;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.placeholder {
  display: inline-block;
  border: 1px dashed var(--border-strong);
  background: repeating-linear-gradient(135deg, var(--surface-2), var(--surface-2) 6px, var(--surface) 6px, var(--surface) 12px);
}
</style>

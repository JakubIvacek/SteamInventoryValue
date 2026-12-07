<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { steamIconUrl } from '../utils/steamImage'

/** Steam item image in a 4:3 well. `mono` renders it as a printed halftone (grayscale, multiplied into the paper). */
const props = withDefaults(defineProps<{ icon: string; width?: number; mono?: boolean }>(), { width: 44, mono: false })
const src = computed(() => steamIconUrl(props.icon, 64))
const failed = ref(false) // a broken image is dropped so the empty well shows instead of a broken-image glyph
watch(src, () => (failed.value = false))
const style = computed(() => ({ '--w': `${props.width}px`, '--h': `${Math.round((props.width * 3) / 4)}px` }))
</script>

<template>
  <span class="thumb" :class="{ mono }" :style="style" aria-hidden="true">
    <img v-if="src && !failed" :src="src" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" @error="failed = true" />
  </span>
</template>

<style scoped>
.thumb {
  display: inline-flex;
  flex: none;
  width: var(--w);
  height: var(--h);
  background: var(--paper-dim);
  border: 1px solid var(--rule);
}
.thumb img { width: 100%; height: 100%; object-fit: contain; }
.thumb.mono img { filter: grayscale(1) contrast(1.15); mix-blend-mode: multiply; transition: filter var(--duration-fast); }
.thumb.mono:hover img,
li:hover > .thumb.mono img { filter: none; mix-blend-mode: normal; }
</style>

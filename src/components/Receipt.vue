<script setup lang="ts">
import { computed, useAttrs } from 'vue'

/** Paper slip with perforated top and bottom edges. class/style go on the outer wrapper, every other attribute
 *  (role, aria-*, onSubmit...) on the paper element itself. */
withDefaults(defineProps<{ tag?: string }>(), { tag: 'div' })
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const outer = computed(() => ({ class: attrs.class, style: attrs.style }))
const inner = computed(() => {
  const { class: _c, style: _s, ...rest } = attrs
  return rest
})
</script>

<template>
  <div class="receipt" v-bind="outer">
    <div class="perf" aria-hidden="true" />
    <component :is="tag" v-bind="inner" class="paper"><slot /></component>
    <div class="perf bottom" aria-hidden="true" />
  </div>
</template>

<style scoped>
.paper { position: relative; background: var(--paper); padding: 22px 26px 26px; }
</style>

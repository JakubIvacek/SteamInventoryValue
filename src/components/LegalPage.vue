<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { APP_NAME } from '../config'
import Receipt from './Receipt.vue'

// Legal pages are English-only for every UI locale, so the content carries lang="en".
const props = defineProps<{ caption: string; title: string; effective: string }>()

onMounted(() => {
  document.title = `${props.title} — ${APP_NAME}`
})
onUnmounted(() => {
  document.title = APP_NAME
})
</script>

<template>
  <section class="legal">
    <Receipt tag="article" lang="en">
      <p class="caption">{{ caption }}</p>
      <h1>{{ title }}</h1>
      <p class="effective mono">Effective from <time :datetime="effective">{{ effective }}</time></p>
      <div class="content">
        <slot />
      </div>
    </Receipt>
  </section>
</template>

<style scoped>
.legal { max-width: 720px; margin: 16px auto 0; }
.legal :deep(.paper) { padding: 26px 40px 36px; }
h1 { margin: 18px 0 4px; font-size: var(--text-2xl); line-height: 1.1; letter-spacing: -0.01em; }
.effective { margin: 0 0 8px; font-size: var(--text-sm); color: var(--ink-2); }
.content { font-size: 16px; line-height: 1.6; }
.content :deep(p), .content :deep(ul) { max-width: 68ch; }
.content :deep(h2) { margin: 28px 0 6px; padding-top: 14px; border-top: 1px dotted var(--rule-dot); font-size: var(--text-lg); line-height: 1.2; }
.content :deep(p) { margin: 0 0 10px; }
.content :deep(ul) { margin: 0 0 10px; padding-left: 22px; }
.content :deep(li) { margin-bottom: 4px; }
.content :deep(a) { color: var(--ink); }
@media (max-width: 559px) {
  .legal :deep(.paper) { padding: 22px 20px 28px; }
  h1 { font-size: var(--text-xl); }
}
</style>

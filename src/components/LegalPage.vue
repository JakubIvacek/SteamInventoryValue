<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { APP_NAME } from '../config'
import Receipt from './Receipt.vue'

// Legal pages are English-only for every UI locale, so the content carries lang="en".
const props = defineProps<{ caption: string; title: string; effective: string }>()

const router = useRouter()

// Return to the page the visitor came from inside the app; a direct visit (no in-app history) goes home.
function goBack(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  if (!window.history.state?.back) return
  e.preventDefault()
  router.back()
}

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
      <RouterLink class="back mono" :to="{ name: 'home' }" @click="goBack"><span class="arrow" aria-hidden="true">←</span> <span class="label">Back</span></RouterLink>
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
/* Sits in the top-left corner of the slip, on the caption line. */
.back {
  position: absolute; top: 13px; left: 32px;
  display: inline-flex; align-items: center; gap: 6px;
  min-height: var(--tap); padding: 0 8px;
  font-size: var(--text-sm); font-weight: 600; color: var(--ink); text-decoration: none;
}
.back .arrow { font-family: var(--font-body); font-size: 1.35em; line-height: 1; }
.back:hover { color: var(--stamp); }
.back:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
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
  .back { top: 9px; left: 12px; }
  /* Too narrow for the word next to the centred caption: keep it for screen readers only. */
  .back .label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  h1 { font-size: var(--text-xl); }
}
</style>

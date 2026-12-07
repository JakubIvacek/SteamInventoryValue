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
      <span class="cut" aria-hidden="true" />
      <RouterLink class="back" :to="{ name: 'home' }" @click="goBack">
        <svg class="ear" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon class="flap" points="100,0 100,100 0,100" />
          <line class="crease" x1="100" y1="0" x2="0" y2="100" />
        </svg>
        <span class="label" aria-hidden="true">
          <svg class="arrow" viewBox="0 0 14 12" width="14" height="12"><path d="M13 6H2M6.5 1.5 2 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" /></svg>
          BACK
        </span>
        <span class="sr-only">Back</span>
      </RouterLink>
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
/* Header band: the slip's top-left corner is folded over (dog-ear) and its red underside is the back link.
   --ear is a multiple of the 14px perforation pitch, so the fold edge lands between two scallops.
   The caption shares a baseline with the flap's label; its rule runs just below the fold. */
.legal { --ear: 84px; }
.legal .caption { padding-top: 20px; padding-bottom: 17px; }
/* The corner that folded away: shows the page behind the slip, perforation included. */
.cut, .back {
  position: absolute; top: calc(-1 * var(--perf)); left: 0;
  width: var(--ear); height: var(--ear);
}
.cut { background: var(--page); clip-path: polygon(0 0, 100% 0, 0 100%); }
/* Hit area: the flap plus a sliver past the fold, so the far end of the cut-out is not a link
   while the target still holds a 44px square. */
.back {
  z-index: 1;
  clip-path: polygon(100% 0, 100% 100%, 0 100%, 0 72%, 72% 0);
  color: var(--paper); text-decoration: none;
}
.ear {
  position: absolute; inset: 0; width: 100%; height: 100%; display: block;
  clip-path: polygon(100% 0, 100% 100%, 0 100%);
}
.ear * { vector-effect: non-scaling-stroke; }
.flap {
  fill: var(--stamp); stroke: transparent; stroke-width: 6;
  transition: fill var(--duration-fast) ease;
}
.crease { stroke: color-mix(in srgb, var(--stamp) 65%, black); stroke-width: 1.5; }
.label {
  position: absolute; right: 7px; bottom: 9px;
  display: inline-flex; align-items: center; gap: 4px;
  font: 700 11px/1 var(--font-mono); letter-spacing: 0.06em; white-space: nowrap;
  transition: transform var(--duration-fast) ease;
}
.arrow { flex: none; }
.back:hover { color: var(--paper); }
.back:hover .flap, .back:focus-visible .flap { fill: color-mix(in srgb, var(--stamp) 86%, black); }
.back:hover .label { transform: translateX(-2px); }
/* Focus traces the flap itself: a 6px stroke clipped to the triangle leaves a 3px ink edge inside it. */
.back:focus-visible { outline: none; }
.back:focus-visible .flap { stroke: var(--ink); }
.back:focus-visible .crease { visibility: hidden; }
@media (prefers-reduced-motion: reduce) {
  .flap, .label { transition: none; }
}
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
  .legal { --ear: 70px; }
  .legal :deep(.paper) { padding: 22px 20px 28px; }
  /* Centre the caption in the space right of the flap. */
  .legal .caption { padding: 11px 0 16px calc(var(--ear) - 20px); }
  .label { right: 6px; bottom: 8px; gap: 3px; font-size: 10px; letter-spacing: 0.03em; }
  .arrow { width: 12px; height: 10px; }
  h1 { font-size: var(--text-xl); }
}
</style>

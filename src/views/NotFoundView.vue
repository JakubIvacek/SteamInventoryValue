<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
</script>

<template>
  <section class="nf">
    <p class="code rise" aria-hidden="true">404</p>
    <div class="card body rise" style="--i: 1">
      <h1>{{ t('notFound.title') }}</h1>
      <p>{{ t('notFound.body') }}</p>
      <RouterLink class="btn" :to="{ name: 'home' }">
        <span class="arrow" aria-hidden="true">←</span>
        {{ t('notFound.back') }}
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.nf {
  position: relative;
  max-width: 560px;
  margin: var(--space-6) auto 0;
  text-align: center;
}
.code {
  /* sits on the card's top edge: the baseline overlaps it by a hair, the glyphs stay whole */
  margin: 0 0 -0.08em;
  padding-right: 0.08em; /* optical centring: negative tracking leaves the last glyph's space trailing */
  font-family: var(--font-mono);
  font-size: clamp(6rem, 3rem + 14vw, 11rem);
  font-weight: var(--weight-bold);
  letter-spacing: -0.08em;
  line-height: 1;
  color: transparent;
  -webkit-text-stroke: 1.5px var(--border-control);
  opacity: 0.6;
  user-select: none;
}
.body {
  padding: var(--space-8) var(--space-6);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}
.body::before {
  content: '';
  position: absolute;
  inset: -1px var(--space-8) auto;
  height: 2px;
  background: var(--accent);
}
h1 { font-size: var(--text-xl); letter-spacing: var(--tracking-display); margin-bottom: var(--space-2); }
p { color: var(--ink-2); margin: 0 0 var(--space-6); }
.arrow { font-family: var(--font-mono); transition: transform var(--duration-normal) var(--ease-out); }
.btn:hover .arrow { transform: translateX(-3px); }
</style>

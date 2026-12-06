<script setup lang="ts">
import { Analytics } from '@vercel/analytics/vue'
import AppFooter from './components/AppFooter.vue'
import LocaleSwitch from './components/LocaleSwitch.vue'
import { useAppLocale } from './composables/useAppLocale'
import logoUrl from './assets/logo.svg'

const { t } = useAppLocale()
</script>

<template>
  <a class="skip" href="#main">{{ t('app.skipToContent') }}</a>
  <header class="topbar">
    <div class="container topbar-inner">
      <RouterLink to="/" class="brand" :aria-label="t('app.name')">
        <img :src="logoUrl" alt="" width="245" height="32" />
      </RouterLink>
      <LocaleSwitch />
    </div>
  </header>

  <main id="main" class="container main" tabindex="-1">
    <RouterView />
  </main>

  <AppFooter />

  <Analytics />
</template>

<style scoped>
.skip {
  position: absolute;
  left: var(--space-2);
  top: -100px;
  z-index: var(--z-overlay);
  padding: var(--space-2) var(--space-3);
  background: var(--accent);
  color: var(--accent-ink);
  font-weight: var(--weight-semibold);
  border-radius: var(--radius-sm);
}
.skip:focus { top: var(--space-2); }
.topbar {
  position: relative;
  border-bottom: 1px solid var(--border);
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 68px;
}
.brand {
  display: inline-flex;
  align-items: center;
  min-height: var(--tap);
  min-width: 0;
  border-radius: var(--radius-sm);
  transition: opacity var(--duration-fast);
}
.brand:hover { opacity: 0.86; }
.brand img {
  display: block;
  height: 28px;
  width: auto;
  max-width: 100%;
}
.main {
  flex: 1 0 auto;
  padding-block: var(--space-6) var(--space-12);
  outline: none;
}
@media (min-width: 860px) {
  .main { padding-block: var(--space-8) var(--space-16); }
}
</style>

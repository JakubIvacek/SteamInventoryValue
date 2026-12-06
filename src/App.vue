<script setup lang="ts">
import { Analytics } from '@vercel/analytics/vue'
import AppFooter from './components/AppFooter.vue'
import LocaleSwitch from './components/LocaleSwitch.vue'
import { useAppLocale } from './composables/useAppLocale'

const { t } = useAppLocale()
</script>

<template>
  <a class="skip" href="#main">{{ t('app.skipToContent') }}</a>
  <header class="topbar">
    <div class="container topbar-inner">
      <RouterLink to="/" class="brand">{{ t('app.name') }}</RouterLink>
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
  background: var(--surface-3);
  border-radius: var(--radius-sm);
}
.skip:focus { top: var(--space-2); }
.topbar {
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding-block: var(--space-3);
}
.brand {
  color: var(--ink);
  font-family: var(--font-display);
  font-weight: var(--weight-bold);
  text-decoration: none;
  min-width: 0;
}
.main {
  padding-block: var(--space-6);
  min-height: 60vh;
  outline: none;
}
</style>

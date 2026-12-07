<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Analytics } from '@vercel/analytics/vue'
import AppFooter from './components/AppFooter.vue'
import LocaleSwitch from './components/LocaleSwitch.vue'
import { useAppLocale } from './composables/useAppLocale'
import HeaderLookup from './components/HeaderLookup.vue'

const { t } = useAppLocale()
const route = useRoute()
</script>

<template>
  <a class="skip" href="#main">{{ t('app.skipToContent') }}</a>
  <header>
    <div class="container topbar-inner">
      <RouterLink to="/" class="brand">
        <svg class="mark" viewBox="13 4.5 39.5 53.5" width="22" height="30" aria-hidden="true" focusable="false">
          <path d="M13 6h38v44l-4.75 6-4.75-6-4.75 6-4.75-6-4.75 6-4.75-6-4.75 6-4.75-6Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3" />
          <rect x="20" y="15" width="24" height="3.5" fill="var(--ink)" />
          <rect x="20" y="23" width="16" height="3.5" fill="var(--ink)" />
          <rect x="20" y="33" width="24" height="1.5" fill="var(--ink)" />
          <rect x="20" y="36.5" width="24" height="1.5" fill="var(--ink)" />
          <rect x="31" y="41" width="13" height="5" fill="var(--stamp)" />
        </svg>
        {{ t('app.name') }}
      </RouterLink>
      <HeaderLookup v-if="route.name === 'inventory'" class="lookup" />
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
.skip { position: absolute; left: 8px; top: -100px; z-index: var(--z-overlay); padding: 8px 12px; background: var(--ink); color: var(--paper); font-weight: 600; }
.skip:focus { top: 8px; }
.topbar-inner { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; padding-block: 12px; }
.brand { display: inline-flex; align-items: center; gap: 10px; min-height: var(--tap); margin-right: auto; color: var(--ink); text-decoration: none; font-weight: 700; font-size: 18px; letter-spacing: -0.01em; }
.brand:hover { color: var(--ink); }
.mark { flex: none; }
@media (max-width: 559px) {
  .brand { font-size: 16px; }
  /* wordmark and language on the first row, the profile form stacked under them */
  .lookup { order: 3; flex-basis: 100%; max-width: none; }
}
.main { flex: 1 0 auto; padding-block: 16px 16px; outline: none; }
@media (min-width: 860px) { .main { padding-block: 24px 24px; } }
</style>

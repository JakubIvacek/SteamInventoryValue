<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="inner">
      <div class="legal">
        <p>{{ t('footer.disclaimer') }}</p>
        <p>{{ t('footer.privacy') }}</p>
        <p>{{ t('footer.copyright', { year }) }}</p>
      </div>
      <p class="source">
        {{ t('footer.prices') }}
        <a href="https://skinport.com" target="_blank" rel="noopener noreferrer">Skinport</a>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.footer { max-width: var(--container); width: 100%; margin: 56px auto 0; padding: 0 24px 32px; }
.inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; padding-top: 14px; border-top: 1px solid var(--rule); font-size: var(--text-sm); color: var(--ink-2); }
.legal p, .source { margin: 0 0 2px; }
.legal { max-width: 68ch; }
a { color: var(--ink); display: inline-flex; align-items: center; min-height: 24px; }
@media (max-width: 559px) { .footer { padding: 0 16px 28px; } }
</style>

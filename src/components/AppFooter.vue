<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'
import { GITHUB_URL } from '../config'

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
      <div class="side">
        <p class="source">
          {{ t('footer.prices') }}
          <a href="https://skinport.com" target="_blank" rel="noopener noreferrer">Skinport</a>
        </p>
        <ul class="links">
          <li><RouterLink :to="{ name: 'privacy' }">{{ t('footer.privacyLink') }}</RouterLink></li>
          <li><RouterLink :to="{ name: 'terms' }">{{ t('footer.termsLink') }}</RouterLink></li>
          <li><a :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">GitHub<span aria-hidden="true"> ↗</span></a></li>
        </ul>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer { max-width: var(--container); width: 100%; margin: 56px auto 0; padding: 0 24px 32px; }
.inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; padding-top: 14px; border-top: 1px solid var(--rule); font-size: var(--text-sm); color: var(--ink-2); }
.legal p, .source { margin: 0 0 2px; }
.side { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.links { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 14px; margin: 0; padding: 0; list-style: none; }
.legal { max-width: 68ch; }
a { color: var(--ink); display: inline-flex; align-items: center; min-height: 24px; }
@media (max-width: 559px) {
  .footer { padding: 0 16px 28px; }
  .side { align-items: flex-start; }
  .links { justify-content: flex-start; }
}
</style>

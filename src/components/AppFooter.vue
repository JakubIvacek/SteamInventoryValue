<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
</script>

<template>
  <footer class="container footer">
    <p>{{ t('footer.disclaimer') }}</p>
    <p>
      {{ t('footer.prices') }}
      <a href="https://skinport.com" target="_blank" rel="noopener noreferrer">Skinport</a>
    </p>
    <p>{{ t('footer.privacy') }}</p>
  </footer>
</template>

<style scoped>
.footer {
  padding-block: var(--space-6);
  font-size: var(--text-sm);
  color: var(--muted);
  border-top: 1px solid var(--border);
  margin-top: var(--space-8);
}
.footer p {
  margin: 0 0 var(--space-1);
}
.footer a {
  color: var(--accent);
}
</style>

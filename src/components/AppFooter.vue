<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="container inner">
      <div class="legal">
        <p>{{ t('footer.disclaimer') }}</p>
        <p>{{ t('footer.privacy') }}</p>
        <p class="copy">{{ t('footer.copyright', { year }) }}</p>
      </div>
      <p class="source">
        <span class="eyebrow">{{ t('footer.prices') }}</span>
        <a href="https://skinport.com" target="_blank" rel="noopener noreferrer">Skinport</a>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  border-top: 1px solid var(--border);
  background: linear-gradient(to bottom, var(--surface), var(--page));
  font-size: var(--text-sm);
  color: var(--muted);
}
.inner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-4) var(--space-10);
  padding-block: var(--space-8) var(--space-10);
}
.legal { max-width: 68ch; }
.legal p { margin: 0 0 var(--space-1); }
.legal .copy {
  margin-top: var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-wide);
  color: var(--ink-2);
}
.source {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
}
.source a {
  display: inline-flex;
  align-items: center;
  min-height: var(--tap);
  font-family: var(--font-mono);
  font-weight: var(--weight-medium);
  margin-block: calc((var(--tap) - 1.5em) / -2);
}
</style>

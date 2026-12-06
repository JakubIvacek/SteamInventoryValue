<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'
import { SUPPORTED_LOCALES, persistLocale, type LocaleCode } from '../i18n'

const { t, locale } = useAppLocale()

function onChange(e: Event) {
  const code = (e.target as HTMLSelectElement).value as LocaleCode
  locale.value = code
  persistLocale(code)
}
</script>

<template>
  <span class="select locale">
    <select class="control" :value="locale" :aria-label="t('app.language')" @change="onChange">
      <option v-for="l in SUPPORTED_LOCALES" :key="l.code" :value="l.code">{{ l.label }}</option>
    </select>
  </span>
</template>

<style scoped>
.locale .control {
  background: transparent;
  border-color: var(--border-strong);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.locale .control:hover { border-color: var(--border-control); background: var(--surface); }
</style>

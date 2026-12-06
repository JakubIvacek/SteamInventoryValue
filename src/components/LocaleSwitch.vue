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
  <select class="control" :value="locale" :aria-label="t('app.language')" @change="onChange">
    <option v-for="l in SUPPORTED_LOCALES" :key="l.code" :value="l.code">{{ l.label }}</option>
  </select>
</template>

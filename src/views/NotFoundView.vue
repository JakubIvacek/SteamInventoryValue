<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
</script>

<template>
  <section class="nf card">
    <h1>{{ t('notFound.title') }}</h1>
    <p>{{ t('notFound.body') }}</p>
    <RouterLink class="btn" :to="{ name: 'home' }">{{ t('notFound.back') }}</RouterLink>
  </section>
</template>

<style scoped>
.nf { max-width: 480px; margin: var(--space-8) auto; text-align: center; }
h1 { font-size: var(--text-xl); margin-bottom: var(--space-2); }
p { color: var(--ink-2); margin: 0 0 var(--space-4); }
</style>

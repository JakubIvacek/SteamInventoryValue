<script setup lang="ts">
import Receipt from '../components/Receipt.vue'
import { useAppLocale } from '../composables/useAppLocale'

const { t } = useAppLocale()
</script>

<template>
  <section class="nf">
    <Receipt>
      <p class="caption">{{ t('receipt.ticket404') }}</p>
      <div class="stamp void" aria-hidden="true">{{ t('receipt.void') }}</div>
      <h1>{{ t('notFound.title') }}</h1>
      <p class="body">{{ t('notFound.body') }}</p>
      <RouterLink class="btn" :to="{ name: 'home' }">{{ t('notFound.back') }}</RouterLink>
    </Receipt>
  </section>
</template>

<style scoped>
.nf { max-width: 480px; margin: 24px auto 0; }
.nf :deep(.paper) { display: flex; flex-direction: column; gap: 12px; min-height: 220px; }
.void { right: 28px; top: 64px; font-size: 30px; }
h1 { font-size: var(--text-lg); }
.body { margin: 0; font-size: var(--text-body); color: var(--ink-2); }
.btn { align-self: flex-start; margin-top: 8px; }
</style>

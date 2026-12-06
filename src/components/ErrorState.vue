<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ApiErrorCode } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'

const SETTINGS_URL = 'https://steamcommunity.com/my/edit/settings'
const DEFAULT_RETRY_SEC = 30
const MAX_COUNTDOWN_SEC = 120

const props = defineProps<{
  code: ApiErrorCode | 'NETWORK'
  retryAfterSec?: number
  /** Hide the retry button (e.g. when the only way forward is editing the input). */
  noRetry?: boolean
}>()
const emit = defineEmits<{ retry: [] }>()
const { t } = useAppLocale()

const isPrivate = computed(() => props.code === 'PROFILE_PRIVATE' || props.code === 'INVENTORY_PRIVATE')
// A wait longer than the cap (hourly limit) is shown as-is with a manual retry instead of looping auto-retries.
const waitSec = computed(() => Math.max(Math.ceil(props.retryAfterSec ?? DEFAULT_RETRY_SEC), 1))
const longWaitMin = computed(() => (props.code === 'RATE_LIMITED' && waitSec.value > MAX_COUNTDOWN_SEC ? Math.ceil(waitSec.value / 60) : 0))
const autoRetry = computed(() => props.code === 'RATE_LIMITED' && longWaitMin.value === 0)
const canRetry = computed(
  () => !props.noRetry && props.code !== 'INVALID_APPID' && props.code !== 'PROFILE_NOT_FOUND' && props.code !== 'INVALID_INPUT',
)

const remaining = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

function stop() {
  if (timer) clearInterval(timer)
  timer = null
}

function retry() {
  stop()
  remaining.value = 0
  emit('retry')
}

watch(
  () => [props.code, props.retryAfterSec] as const,
  () => {
    stop()
    if (!autoRetry.value) return
    remaining.value = waitSec.value
    timer = setInterval(() => {
      remaining.value -= 1
      if (remaining.value <= 0) retry()
    }, 1000)
  },
  { immediate: true },
)
onBeforeUnmount(stop)
</script>

<template>
  <section class="error card" :class="{ soft: code === 'BUSY' || code === 'RATE_LIMITED' }" role="alert">
    <h2>{{ t(`errors.${code}.title`) }}</h2>
    <p>{{ t(`errors.${code}.body`) }}</p>

    <template v-if="isPrivate">
      <h3 class="steps-title">{{ t('errors.steps') }}</h3>
      <ol class="steps">
        <li>{{ t(`errors.${code}.step1`) }}</li>
        <li>{{ t(`errors.${code}.step2`) }}</li>
        <li>{{ t(`errors.${code}.step3`) }}</li>
      </ol>
      <p>
        <a :href="SETTINGS_URL" target="_blank" rel="noopener noreferrer">{{ t('errors.openSettings') }}</a>
      </p>
    </template>

    <p v-if="autoRetry && remaining > 0" class="countdown" aria-live="polite">{{ t('errors.countdown', { n: remaining }) }}</p>

    <p v-if="longWaitMin > 0" class="countdown">{{ t('errors.waitLong', { n: longWaitMin }) }}</p>

    <div class="actions">
      <button v-if="canRetry" type="button" class="btn" @click="retry">
        {{ autoRetry ? t('common.retryNow') : t('common.retry') }}
      </button>
      <slot />
    </div>
  </section>
</template>

<style scoped>
.error {
  width: 100%;
  max-width: 640px;
  margin-inline: auto;
  border-color: rgba(224, 82, 79, 0.4);
}
.error.soft { border-color: rgba(227, 179, 65, 0.4); }
h2 { font-size: var(--text-lg); margin-bottom: var(--space-2); }
p { color: var(--ink-2); margin: 0 0 var(--space-3); }
.steps-title {
  font-size: var(--text-base);
  margin: var(--space-4) 0 var(--space-2);
}
.steps {
  margin: 0 0 var(--space-3);
  padding-left: var(--space-6);
  color: var(--ink-2);
}
.steps li { margin-bottom: var(--space-1); }
.countdown { font-variant-numeric: tabular-nums; color: var(--warn); }
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
  margin-top: var(--space-2);
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ApiErrorCode } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import Receipt from './Receipt.vue'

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

const isSoft = computed(() => props.code === 'BUSY' || props.code === 'RATE_LIMITED' || props.code === 'STEAM_RATE_LIMITED')
const isPrivate = computed(() => props.code === 'PROFILE_PRIVATE' || props.code === 'INVENTORY_PRIVATE')
// A wait longer than the cap (hourly limit) is shown as-is with a manual retry instead of looping auto-retries.
const waitSec = computed(() => Math.max(Math.ceil(props.retryAfterSec ?? DEFAULT_RETRY_SEC), 1))
const longWaitMin = computed(() => (props.code === 'RATE_LIMITED' && waitSec.value > MAX_COUNTDOWN_SEC ? Math.ceil(waitSec.value / 60) : 0))
const autoRetry = computed(() => props.code === 'RATE_LIMITED' && longWaitMin.value === 0)
const canRetry = computed(
  () => !props.noRetry && props.code !== 'INVALID_APPID' && props.code !== 'PROFILE_NOT_FOUND' && props.code !== 'INVALID_INPUT',
)

const remaining = ref(0)
const clock = computed(() => `${Math.floor(remaining.value / 60)}:${String(remaining.value % 60).padStart(2, '0')}`)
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
  <Receipt class="slip">
    <p class="caption">{{ isSoft ? t('receipt.wait') : t('receipt.declined') }}</p>
    <div v-if="isPrivate" class="stamp private" aria-hidden="true">{{ t('receipt.private') }}</div>
    <div class="msg" role="alert">
      <h2>{{ t(`errors.${code}.title`) }}</h2>
      <p class="body">{{ t(`errors.${code}.body`) }}</p>
    </div>

    <ol v-if="isPrivate" class="steps">
      <li v-for="n in 3" :key="n">{{ t(`errors.${code}.step${n}`) }}</li>
    </ol>

    <div v-if="autoRetry && remaining > 0" class="wait" aria-hidden="true">
      <div class="mono small">{{ t('receipt.retryingIn') }}</div>
      <div class="mono clock">{{ clock }}</div>
    </div>
    <p v-if="longWaitMin > 0" class="body">{{ t('errors.waitLong', { n: longWaitMin }) }}</p>

    <div class="actions">
      <button v-if="canRetry" type="button" class="btn" :class="{ secondary: autoRetry }" @click="retry">
        {{ autoRetry ? t('common.retryNow') : t('common.retry') }}
      </button>
      <a v-if="isPrivate" :href="SETTINGS_URL" target="_blank" rel="noopener noreferrer">{{ t('errors.openSettings') }}<span aria-hidden="true"> ↗</span></a>
      <slot />
    </div>
  </Receipt>
</template>

<style scoped>
.slip { width: 100%; max-width: 480px; margin-inline: auto; }
.slip :deep(.paper) { display: flex; flex-direction: column; gap: 12px; }
.private { right: 22px; top: 58px; }
h2 { font-size: var(--text-lg); margin-bottom: 8px; }
.body { margin: 0; font-size: var(--text-body); color: var(--ink-2); }
.steps { margin: 4px 0 0; padding-left: 22px; display: flex; flex-direction: column; gap: 6px; font-size: var(--text-body); }
.wait { border: 1.5px dashed var(--rule-dash); padding: 14px; text-align: center; }
.small { font-size: var(--text-sm); color: var(--ink-2); }
.clock { font-size: 44px; font-weight: 600; line-height: 1.1; }
.actions { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin-top: 4px; }
.actions a:not(.btn) { display: inline-flex; align-items: center; min-height: var(--tap); font-size: var(--text-body); }
</style>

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
  <section class="error card" :class="{ soft: isSoft }" role="alert">
    <div class="head">
      <span class="sign" aria-hidden="true">{{ isSoft ? '…' : '!' }}</span>
      <div>
        <h2>{{ t(`errors.${code}.title`) }}</h2>
        <p class="body">{{ t(`errors.${code}.body`) }}</p>
      </div>
    </div>

    <template v-if="isPrivate">
      <h3 class="steps-title">{{ t('errors.steps') }}</h3>
      <ol class="steps">
        <li v-for="n in 3" :key="n">
          <span class="step-no" aria-hidden="true">{{ String(n).padStart(2, '0') }}</span>
          <span>{{ t(`errors.${code}.step${n}`) }}</span>
        </li>
      </ol>
      <p class="settings">
        <a :href="SETTINGS_URL" target="_blank" rel="noopener noreferrer">{{ t('errors.openSettings') }}<span class="ext" aria-hidden="true">↗</span></a>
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
  max-width: 680px;
  margin-inline: auto;
  padding: var(--space-6) var(--space-5) var(--space-5);
  border-color: var(--danger-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  background:
    radial-gradient(420px 200px at 0% 0%, var(--danger-soft), transparent 70%),
    var(--surface);
  animation: rise var(--duration-slow) var(--ease-out) both;
}
.error.soft {
  border-color: var(--warn-border);
  background:
    radial-gradient(420px 200px at 0% 0%, var(--warn-soft), transparent 70%),
    var(--surface);
}
.head { display: flex; gap: var(--space-4); align-items: flex-start; }
.sign {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: var(--radius-md);
  background: var(--danger);
  color: var(--accent-ink);
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: 1;
}
.soft .sign { background: var(--warn); }
h2 { font-size: var(--text-xl); letter-spacing: var(--tracking-display); margin: 2px 0 var(--space-2); }
p { color: var(--ink-2); margin: 0 0 var(--space-3); }
.body { margin: 0; max-width: 58ch; }
.steps-title {
  margin: var(--space-6) 0 var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--muted);
}
.steps {
  list-style: none;
  margin: 0 0 var(--space-3);
  padding: 0;
  color: var(--ink-2);
  border-top: 1px solid var(--border);
}
.steps li {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--border);
}
.step-no {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--accent);
  padding-top: 2px;
}
.settings a {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: var(--tap);
  font-weight: var(--weight-medium);
}
.ext { font-family: var(--font-mono); }
.countdown {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  color: var(--warn);
  margin-top: var(--space-4);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
  margin-top: var(--space-5);
}
@media (min-width: 640px) {
  .error { padding: var(--space-8); }
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { parseProfileInput } from '../../shared/steamid.js'
import { ALLOWED_APPIDS } from '../../shared/games.js'
import { ApiError, resolveProfile } from '../api/client'
import ErrorState from '../components/ErrorState.vue'
import GamePicker from '../components/GamePicker.vue'
import ProfileInput from '../components/ProfileInput.vue'
import { useAppLocale } from '../composables/useAppLocale'

const GAME_KEY = 'steaminvvalue:game'
const DEFAULT_APPID = 730

function loadGame(): number {
  try {
    const n = Number(localStorage.getItem(GAME_KEY))
    return ALLOWED_APPIDS.has(n) ? n : DEFAULT_APPID
  } catch {
    return DEFAULT_APPID
  }
}

const { t } = useAppLocale()
const router = useRouter()
const input = ref('')
const appid = ref(loadGame())
const attempted = ref(false)
const busy = ref(false)
const error = ref<ApiError | null>(null)

const parsed = computed(() => parseProfileInput(input.value))
const showInvalid = computed(() => attempted.value && !parsed.value)

function onGame(id: number) {
  appid.value = id
  try {
    localStorage.setItem(GAME_KEY, String(id))
  } catch {
    // not persisted
  }
}

let submitSeq = 0
onBeforeUnmount(() => submitSeq++) // invalidates any in-flight resolve so it cannot navigate after we left

async function submit() {
  attempted.value = true
  error.value = null
  const p = parsed.value
  if (!p || busy.value) return
  // A 17-digit id needs no lookup. The UI never depends on resolve to decide about visibility.
  if (p.kind === 'steamid') {
    await router.push({ name: 'inventory', params: { steamid: p.steamid, appid: appid.value } })
    return
  }
  busy.value = true
  const mine = ++submitSeq
  try {
    const { profile } = await resolveProfile(input.value)
    if (mine !== submitSeq) return // superseded by a newer submit, or the view is gone
    await router.push({ name: 'inventory', params: { steamid: profile.steamid, appid: appid.value } })
  } catch (e) {
    if (mine !== submitSeq) return
    error.value = e instanceof ApiError ? e : new ApiError('INTERNAL', 500, 'Unknown error')
  } finally {
    if (mine === submitSeq) busy.value = false
  }
}
</script>

<template>
  <section class="home">
    <h1>{{ t('home.title') }}</h1>
    <p class="sub">{{ t('home.subtitle') }}</p>

    <form class="card form" novalidate @submit.prevent="submit">
      <ProfileInput v-model="input" :show-error="showInvalid" :disabled="busy" />
      <GamePicker :model-value="appid" @update:model-value="onGame" />
      <button type="submit" class="btn submit" :disabled="busy">
        {{ busy ? t('home.resolving') : t('home.submit') }}
      </button>
    </form>

    <ErrorState v-if="error" class="err" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="submit" />
  </section>
</template>

<style scoped>
.home { max-width: 720px; margin-inline: auto; padding-top: var(--space-6); }
h1 { font-size: var(--text-xl); line-height: 1.15; }
.sub { color: var(--ink-2); margin: var(--space-3) 0 var(--space-6); max-width: 56ch; }
.form { display: grid; gap: var(--space-5); padding: var(--space-5); }
.submit { min-height: 48px; font-size: var(--text-md); }
.err { margin-top: var(--space-5); }
@media (min-width: 640px) {
  h1 { font-size: var(--text-2xl); }
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { parseProfileInput } from '../../shared/steamid.js'
import { ALLOWED_APPIDS, GAMES } from '../../shared/games.js'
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

// How-it-works ledger. Tags are decorative shorthand for what each step accepts or returns.
const steps = [
  { key: 'paste', tag: 'URL · ID64' },
  { key: 'pick', tag: GAMES.filter((g) => g.enabled).map((g) => g.key.toUpperCase()).join(' · ') },
  { key: 'value', tag: 'SKINPORT' },
] as const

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
    <div class="intro">
      <h1 class="rise">{{ t('home.title') }}</h1>
      <p class="sub rise" style="--i: 2">{{ t('home.subtitle') }}</p>
      <ol class="ledger rise" style="--i: 3">
        <li v-for="(step, idx) in steps" :key="step.key">
          <span class="no" aria-hidden="true">{{ String(idx + 1).padStart(2, '0') }}</span>
          <span class="lbl">{{ t(`home.steps.${step.key}`) }}</span>
          <span class="lead" aria-hidden="true" />
          <span class="tag" aria-hidden="true">{{ step.tag }}</span>
        </li>
      </ol>
    </div>

    <div class="panel rise" style="--i: 2">
      <form class="card form" novalidate @submit.prevent="submit">
        <ProfileInput v-model="input" :show-error="showInvalid" :disabled="busy" />
        <GamePicker :model-value="appid" @update:model-value="onGame" />
        <button type="submit" class="btn submit" :disabled="busy">
          <span>{{ busy ? t('home.resolving') : t('home.submit') }}</span>
          <span class="arrow" aria-hidden="true">→</span>
        </button>
      </form>

      <ErrorState v-if="error" class="err" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="submit" />
    </div>
  </section>
</template>

<style scoped>
.home {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
  padding-top: var(--space-4);
}
/* Chinese has no word spaces to wrap at, so keep words like 库存 whole and break only at the spaces around "Steam". */
h1:lang(zh-CN) { word-break: keep-all; }
h1 {
  font-size: var(--text-display);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-display);
  font-weight: var(--weight-bold);
  max-width: 13ch;
}
.sub {
  color: var(--ink-2);
  font-size: var(--text-md);
  margin: var(--space-5) 0 0;
  max-width: 46ch;
}
.ledger {
  display: none;
  list-style: none;
  margin: var(--space-10) 0 0;
  padding: 0;
  max-width: 500px;
  border-top: 1px solid var(--border);
}
.ledger li {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--border);
}
.ledger .no {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--accent);
}
.ledger .lbl { font-size: var(--text-sm); color: var(--ink-2); }
.ledger .lead { flex: 1; min-width: var(--space-4); border-bottom: 1px dotted var(--border-strong); transform: translateY(-3px); }
.ledger .tag {
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-medium);
  letter-spacing: var(--tracking-wide);
  color: var(--muted);
  white-space: nowrap;
}

.form {
  display: grid;
  gap: var(--space-6);
  padding: var(--space-5);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}
.form::before {
  /* amber hairline across the top edge, like a ticket's perforation */
  content: '';
  position: absolute;
  inset: -1px var(--space-8) auto;
  height: 2px;
  border-radius: 0 0 2px 2px;
  background: var(--accent);
}
.submit {
  min-height: var(--tap-lg);
  justify-content: space-between;
  padding-inline: var(--space-5);
  font-size: var(--text-md);
}
.arrow {
  font-family: var(--font-mono);
  transition: transform var(--duration-normal) var(--ease-out);
}
.submit:hover:not(:disabled) .arrow { transform: translateX(4px); }
.err { margin-top: var(--space-5); }

@media (min-width: 640px) {
  .form { padding: var(--space-8); }
}
@media (min-width: 960px) {
  .home {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: var(--space-12);
    padding-top: var(--space-10);
  }
  .ledger { display: block; }
}
</style>

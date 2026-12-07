<script setup lang="ts">
import { ref } from 'vue'
import { ALLOWED_APPIDS, getGame } from '../../shared/games.js'
import ErrorState from '../components/ErrorState.vue'
import GamePicker from '../components/GamePicker.vue'
import ProfileInput from '../components/ProfileInput.vue'
import Receipt from '../components/Receipt.vue'
import { useAppLocale } from '../composables/useAppLocale'
import { useProfileLookup } from '../composables/useProfileLookup'
import { longGameLabel } from '../utils/gameLabels'

const GAME_KEY = 'steaminvvalue:game'

// Public inventories to try with one click, labelled with the owner's Steam name.
const EXAMPLES = [
  { steamid: '76561198152168882', appid: 730, who: '⛓️𝕲𝕲𝕲⛓' },
  { steamid: '76561198140003704', appid: 730, who: 'Emo Rager' },
  { steamid: '76561198051137786', appid: 570, who: 'Я1pp£R' },
]
  .filter((e) => ALLOWED_APPIDS.has(e.appid))
  .map((e) => ({ ...e, game: longGameLabel(getGame(e.appid)!) }))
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
const appid = ref(loadGame())
const { input, busy, error, showInvalid, submit } = useProfileLookup(appid)

function onGame(id: number) {
  appid.value = id
  try {
    localStorage.setItem(GAME_KEY, String(id))
  } catch {
    // not persisted
  }
}
</script>

<template>
  <section class="home">
    <h1>{{ t('home.title') }}</h1>
    <p class="sub">{{ t('home.subtitle') }}</p>

    <Receipt tag="form" class="request" novalidate @submit.prevent="submit">
      <p class="caption">{{ t('receipt.request') }}</p>
      <ProfileInput v-model="input" :show-error="showInvalid" :disabled="busy" />
      <GamePicker :model-value="appid" @update:model-value="onGame" />
      <button type="submit" class="btn submit" :disabled="busy">{{ busy ? t('home.resolving') : t('home.submit') }}</button>
      <p class="note mono">{{ t('home.note') }}</p>
    </Receipt>

    <nav class="examples" aria-labelledby="ex-h">
      <h2 id="ex-h">{{ t('home.tryExample') }}</h2>
      <ul>
        <li v-for="e in EXAMPLES" :key="`${e.steamid}-${e.appid}`">
          <RouterLink class="ex" :to="{ name: 'inventory', params: { steamid: e.steamid, appid: e.appid } }">
            <span class="game">{{ e.game }}</span>
            <span class="lead" aria-hidden="true" />
            <span class="who">{{ e.who }}</span>
            <span class="arrow" aria-hidden="true">→</span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <ErrorState v-if="error" class="err" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="submit" />
  </section>
</template>

<style scoped>
.home { max-width: 560px; margin: 16px auto 0; }
h1 { text-align: center; font-size: var(--text-display); line-height: 1.05; letter-spacing: -0.015em; margin-bottom: 8px; }
/* Chinese has no word spaces to wrap at, so keep words like 库存 whole and break only at the spaces around "Steam". */
h1:lang(zh-CN) { word-break: keep-all; }
.sub { margin: 0 0 28px; text-align: center; font-size: var(--text-md); color: var(--ink-2); }
.request :deep(.paper) { display: flex; flex-direction: column; gap: 22px; padding: 26px 36px 32px; }
.request :deep(.paper) > .caption { margin-bottom: -4px; padding-bottom: 14px; }
.submit { width: 100%; min-height: 52px; margin-top: 2px; font-size: 18px; font-weight: 700; letter-spacing: 0.02em; }
.note { margin: -6px 0 0; text-align: center; font-size: var(--text-sm); color: var(--ink-2); }
.err { margin-top: 24px; }
.examples { margin-top: 28px; }
.examples h2 { margin: 0 0 4px; font-size: var(--text-body); font-weight: 600; }
.examples ul { list-style: none; margin: 0; padding: 0; }
.ex { display: flex; align-items: baseline; gap: 10px; min-height: var(--tap); padding: 8px 0; color: var(--ink); text-decoration: none; font-size: var(--text-md); }
.ex .lead { flex: 1; min-width: 12px; }
.ex .who { color: var(--ink-2); }
.ex .arrow { font-family: var(--font-mono); }
.ex:hover .game, .ex:hover .arrow { color: var(--stamp); }
.ex:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
@media (max-width: 559px) {
  .request :deep(.paper) { padding: 22px 20px 26px; }
}
</style>

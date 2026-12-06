<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { GAMES, getGame } from '../../shared/games.js'
import ErrorState from '../components/ErrorState.vue'
import CurrencySelect from '../components/CurrencySelect.vue'
import ItemsTable from '../components/ItemsTable.vue'
import NoticeBanner from '../components/NoticeBanner.vue'
import ProfileHeader from '../components/ProfileHeader.vue'
import Skeleton from '../components/Skeleton.vue'
import TopItems from '../components/TopItems.vue'
import ValueShareChart from '../components/ValueShareChart.vue'
import ValueSummary from '../components/ValueSummary.vue'
import { useAppLocale } from '../composables/useAppLocale'
import { useInventory } from '../composables/useInventory'
import { timeAgo } from '../utils/format'
import { APP_NAME } from '../config'

const route = useRoute()
const router = useRouter()
const { t, intlLocale } = useAppLocale()

const steamid = computed(() => String(route.params.steamid ?? ''))
const appid = computed(() => Number(route.params.appid))
const game = computed(() => getGame(appid.value))
const { data, error, loading, reload, top, slices } = useInventory(steamid, appid)

const otherGames = computed(() => GAMES.filter((g) => g.enabled && g.appid !== appid.value))
const isEmpty = computed(() => !!data.value && data.value.totals.itemCount === 0)
const truncated = computed(() => (data.value && data.value.truncated ? data.value.truncated : null))
const staleAgo = computed(() => (data.value?.staleInventory ? timeAgo(data.value.fetchedAt, intlLocale.value) : null))

// INVALID_APPID: send the user back to the game picker.
watch(error, (e) => {
  if (e?.code === 'INVALID_APPID') void router.replace({ name: 'home' })
}, { immediate: true })

watch(
  [data, game],
  () => {
    document.title = data.value && game.value ? `${t('inventory.title', { name: data.value.profile.personaName, game: game.value.label })} — ${APP_NAME}` : APP_NAME
  },
  { immediate: true },
)
</script>

<template>
  <section class="inv">
    <nav v-if="game" class="games" :aria-label="t('inventory.games')">
      <RouterLink
        v-for="g in GAMES.filter((x) => x.enabled)"
        :key="g.appid"
        class="tab"
        :to="{ name: 'inventory', params: { steamid, appid: g.appid } }"
        :aria-current="g.appid === appid ? 'page' : undefined"
        :class="{ active: g.appid === appid }"
      >
        <span class="sym" aria-hidden="true">{{ g.key }}</span>
        <span class="tab-label">{{ g.label }}</span>
      </RouterLink>
    </nav>

    <div v-if="loading" class="loading" role="status" :aria-label="t('inventory.loadingLabel')">
      <div class="sk-head">
        <Skeleton variant="avatar" />
        <div class="sk-lines">
          <Skeleton variant="line" width="min(320px, 70%)" height="28px" />
          <Skeleton variant="line" width="140px" height="14px" />
        </div>
      </div>
      <div class="sk-summary">
        <div class="sk-lines">
          <Skeleton variant="line" width="120px" height="12px" />
          <Skeleton variant="line" width="min(360px, 80%)" height="64px" />
          <Skeleton variant="line" width="180px" height="14px" />
        </div>
        <div class="sk-lines sk-stats">
          <Skeleton v-for="n in 5" :key="n" variant="line" width="100%" height="18px" />
        </div>
      </div>
      <div class="sk-two">
        <Skeleton variant="block" height="320px" />
        <Skeleton variant="block" height="320px" />
      </div>
      <div class="sk-rows">
        <Skeleton v-for="n in 6" :key="n" variant="row" />
      </div>
      <span class="sr-only">{{ t('common.loading') }}</span>
    </div>

    <ErrorState v-else-if="error && error.code !== 'INVALID_APPID'" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="reload">
      <RouterLink class="btn secondary" :to="{ name: 'home' }">{{ t('notFound.back') }}</RouterLink>
    </ErrorState>

    <template v-else-if="data">
      <div class="head rise">
        <ProfileHeader :profile="data.profile" />
        <div class="head-tools">
          <CurrencySelect :rates="data.fx.rates" />
          <button type="button" class="btn secondary reload" @click="reload">
            <span class="reload-icon" aria-hidden="true">↻</span>
            {{ t('inventory.reload') }}
          </button>
        </div>
      </div>

      <div class="banners">
        <NoticeBanner v-if="truncated" tone="warn">{{ t(`inventory.banners.${truncated}`) }}</NoticeBanner>
        <NoticeBanner v-if="staleAgo" tone="warn">{{ t('inventory.banners.stale', { ago: staleAgo }) }}</NoticeBanner>
        <NoticeBanner v-if="data.prices.source === null" tone="warn">{{ t('inventory.banners.noPrices') }}</NoticeBanner>
        <NoticeBanner v-if="data.fx.rates === null">{{ t('inventory.banners.noFx') }}</NoticeBanner>
      </div>

      <section v-if="isEmpty" class="card empty rise" style="--i: 1">
        <ol class="ghost" aria-hidden="true">
          <li v-for="n in 3" :key="n"><span class="g-icon" /><span class="g-line" /><span class="g-val">0.00</span></li>
        </ol>
        <div class="empty-copy">
          <h2>{{ t('inventory.empty.title', { game: game?.label ?? '' }) }}</h2>
          <p>{{ t('inventory.empty.body') }}</p>
          <div class="links">
            <RouterLink v-for="g in otherGames" :key="g.appid" class="btn secondary game-link" :to="{ name: 'inventory', params: { steamid, appid: g.appid } }">
              <span class="sym" aria-hidden="true">{{ g.key }}</span>
              {{ g.label }}
            </RouterLink>
          </div>
        </div>
      </section>

      <template v-else>
        <ValueSummary class="rise" style="--i: 1" :data="data" />
        <div class="two">
          <TopItems class="rise" style="--i: 2" :items="top" :rates="data.fx.rates" />
          <ValueShareChart class="rise" style="--i: 3" :slices="slices" :rates="data.fx.rates" />
        </div>
        <ItemsTable class="rise" style="--i: 4" :items="data.items" :rates="data.fx.rates" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.inv { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); min-width: 0; }

/* Game switcher: a terminal tab strip on a ledger rule. */
.games {
  display: flex;
  gap: var(--space-1);
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-1);
}
.games::-webkit-scrollbar { display: none; }
.tab {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2);
  flex-shrink: 0;
  min-height: var(--tap);
  padding: var(--space-3) var(--space-3) var(--space-3);
  color: var(--muted);
  text-decoration: none;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  transition: color var(--duration-fast);
}
.tab::after {
  content: '';
  position: absolute;
  left: var(--space-2);
  right: var(--space-2);
  bottom: -1px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--accent);
  transform: scaleX(0);
  transition: transform var(--duration-normal) var(--ease-out);
}
.tab:hover { color: var(--ink); }
.tab:hover::after { transform: scaleX(0.35); }
.tab.active { color: var(--ink); }
.tab.active::after { transform: scaleX(1); }
.tab:focus-visible { outline-offset: -2px; border-radius: var(--radius-sm); }
.sym {
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-wide);
  text-transform: uppercase;
}
.tab .sym { color: var(--muted); }
.tab.active .sym { color: var(--accent); }
@media (max-width: 559px) {
  .tab-label {
    /* visually hidden, still the link's accessible name */
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
  .tab { align-items: center; }
  .tab .sym { font-size: var(--text-xs); }
}

.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-4); }
.head-tools { display: flex; gap: var(--space-2); align-items: center; }
.reload-icon {
  display: inline-block;
  font-family: var(--font-mono);
  transition: transform var(--duration-slow) var(--ease-out);
}
.reload:hover .reload-icon { transform: rotate(180deg); }
.banners { display: grid; gap: var(--space-2); }
.banners:empty { display: none; }
.two { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }
.two > * { min-width: 0; }
@media (min-width: 900px) { .two { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); } }

.loading { display: grid; gap: var(--space-5); }
.sk-head { display: flex; align-items: center; gap: var(--space-4); }
.sk-lines { display: grid; gap: var(--space-3); flex: 1; min-width: 0; }
.sk-summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-6) var(--space-10);
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--surface);
}
.sk-summary > .sk-lines { flex: 1 1 280px; }
.sk-stats { max-width: 420px; align-content: center; }
.sk-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: var(--space-5); }
.sk-rows { display: grid; gap: var(--space-2); }

.empty {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  padding: var(--space-6);
  border-radius: var(--radius-xl);
}
.empty h2 { font-size: var(--text-xl); letter-spacing: var(--tracking-display); margin-bottom: var(--space-2); }
.empty p { color: var(--ink-2); margin: 0 0 var(--space-5); }
.ghost {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px dashed var(--border-strong);
}
.ghost li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: 1px dashed var(--border-strong);
}
.g-icon { width: 32px; height: 32px; border-radius: var(--radius-sm); border: 1px dashed var(--border-strong); flex-shrink: 0; }
.g-line { flex: 1; height: 8px; border-radius: 4px; background: var(--surface-2); }
.ghost li:nth-child(2) .g-line { margin-right: 18%; }
.ghost li:nth-child(3) .g-line { margin-right: 32%; }
.g-val { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--muted); }
.links { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.game-link .sym { color: var(--accent); }
@media (min-width: 760px) {
  .empty { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr); align-items: center; padding: var(--space-10); gap: var(--space-10); }
  .ghost { order: 2; }
}
</style>

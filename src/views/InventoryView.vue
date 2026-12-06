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
        {{ g.label }}
      </RouterLink>
    </nav>

    <div v-if="loading" class="loading" role="status" :aria-label="t('inventory.loadingLabel')">
      <div class="sk-head">
        <Skeleton variant="avatar" />
        <Skeleton variant="line" width="40%" />
      </div>
      <Skeleton variant="block" height="170px" />
      <div class="sk-two">
        <Skeleton variant="block" height="300px" />
        <Skeleton variant="block" height="300px" />
      </div>
      <Skeleton v-for="n in 6" :key="n" variant="row" />
      <span class="sr-only">{{ t('common.loading') }}</span>
    </div>

    <ErrorState v-else-if="error && error.code !== 'INVALID_APPID'" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="reload">
      <RouterLink class="btn secondary" :to="{ name: 'home' }">{{ t('notFound.back') }}</RouterLink>
    </ErrorState>

    <template v-else-if="data">
      <div class="head">
        <ProfileHeader :profile="data.profile" />
        <div class="head-tools">
          <CurrencySelect :rates="data.fx.rates" />
          <button type="button" class="btn secondary" @click="reload">{{ t('inventory.reload') }}</button>
        </div>
      </div>

      <div class="banners">
        <NoticeBanner v-if="truncated" tone="warn">{{ t(`inventory.banners.${truncated}`) }}</NoticeBanner>
        <NoticeBanner v-if="staleAgo" tone="warn">{{ t('inventory.banners.stale', { ago: staleAgo }) }}</NoticeBanner>
        <NoticeBanner v-if="data.prices.source === null" tone="warn">{{ t('inventory.banners.noPrices') }}</NoticeBanner>
        <NoticeBanner v-if="data.fx.rates === null">{{ t('inventory.banners.noFx') }}</NoticeBanner>
      </div>

      <section v-if="isEmpty" class="card empty">
        <h2>{{ t('inventory.empty.title', { game: game?.label ?? '' }) }}</h2>
        <p>{{ t('inventory.empty.body') }}</p>
        <div class="links">
          <RouterLink v-for="g in otherGames" :key="g.appid" class="btn secondary" :to="{ name: 'inventory', params: { steamid, appid: g.appid } }">
            {{ g.label }}
          </RouterLink>
        </div>
      </section>

      <template v-else>
        <ValueSummary :data="data" />
        <div class="two">
          <TopItems :items="top" :rates="data.fx.rates" />
          <ValueShareChart :slices="slices" :rates="data.fx.rates" />
        </div>
        <ItemsTable :items="data.items" :rates="data.fx.rates" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.inv { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-4); min-width: 0; }
.games { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.tab {
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--ink-2);
  text-decoration: none;
  font-size: var(--text-sm);
}
.tab:hover { background: var(--surface-3); }
.tab.active { background: var(--accent-soft); border-color: var(--accent); color: var(--ink); }
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-4); }
.head-tools { display: flex; gap: var(--space-2); align-items: center; }
.banners { display: grid; gap: var(--space-2); }
.banners:empty { display: none; }
.two { display: grid; grid-template-columns: 1fr; gap: var(--space-4); }
.two > * { min-width: 0; }
@media (min-width: 860px) { .two { grid-template-columns: 1fr 1fr; } }
.loading { display: grid; gap: var(--space-4); }
.sk-head { display: flex; align-items: center; gap: var(--space-4); }
.sk-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--space-4); }
.empty h2 { font-size: var(--text-lg); margin-bottom: var(--space-2); }
.empty p { color: var(--ink-2); }
.links { display: flex; flex-wrap: wrap; gap: var(--space-2); }
</style>

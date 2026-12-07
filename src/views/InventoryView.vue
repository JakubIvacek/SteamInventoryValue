<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { GAMES, getGame } from '../../shared/games.js'
import CurrencySelect from '../components/CurrencySelect.vue'
import ErrorState from '../components/ErrorState.vue'
import InventoryEmpty from '../components/InventoryEmpty.vue'
import InventoryLoading from '../components/InventoryLoading.vue'
import InventoryReceipt from '../components/InventoryReceipt.vue'
import ItemsList from '../components/ItemsList.vue'
import { useAppLocale } from '../composables/useAppLocale'
import { useInventory } from '../composables/useInventory'
import { APP_NAME } from '../config'

const route = useRoute()
const router = useRouter()
const { t } = useAppLocale()

const steamid = computed(() => String(route.params.steamid ?? ''))
const appid = computed(() => Number(route.params.appid))
const game = computed(() => getGame(appid.value))
const { data, error, loading, reload, top } = useInventory(steamid, appid)

const otherGames = computed(() => GAMES.filter((g) => g.enabled && g.appid !== appid.value))
const isEmpty = computed(() => !!data.value && data.value.totals.itemCount === 0)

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
    <InventoryLoading v-if="loading" />

    <ErrorState v-else-if="error && error.code !== 'INVALID_APPID'" :code="error.code" :retry-after-sec="error.retryAfterSec" @retry="reload">
      <RouterLink class="btn secondary" :to="{ name: 'home' }">{{ t('notFound.back') }}</RouterLink>
    </ErrorState>

    <template v-else-if="data">
      <InventoryEmpty v-if="isEmpty" :game="game" :others="otherGames" :steamid="steamid" :rates="data.fx.rates" />

      <template v-else>
        <div class="slip">
          <InventoryReceipt :data="data" :top="top" :appid="appid" />
          <div class="tools">
            <CurrencySelect :rates="data.fx.rates" />
            <button type="button" class="btn secondary" @click="reload">{{ t('inventory.reload') }}</button>
          </div>
        </div>
        <ItemsList :items="data.items" :rates="data.fx.rates" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.inv { min-width: 0; }
.slip { max-width: var(--receipt-w); margin: 0 auto; }
.tools { display: flex; gap: 8px; justify-content: center; margin-top: 18px; }
</style>

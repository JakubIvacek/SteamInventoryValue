<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { GAMES } from '../../shared/games.js'
import { useAppLocale } from '../composables/useAppLocale'
import { longGameLabel, shortGameLabel } from '../utils/gameLabels'

defineProps<{ steamid: string; appid: number }>()
const { t } = useAppLocale()
const games = GAMES.filter((g) => g.enabled)
</script>

<template>
  <nav class="tabs" :aria-label="t('inventory.games')">
    <RouterLink
      v-for="g in games"
      :key="g.appid"
      class="tab"
      :to="{ name: 'inventory', params: { steamid, appid: g.appid } }"
      :aria-current="g.appid === appid ? 'page' : undefined"
    >
      <span class="long">{{ longGameLabel(g) }}</span>
      <span class="short">{{ shortGameLabel(g) }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabs { display: grid; grid-template-columns: repeat(4, minmax(0, auto)); justify-content: center; margin: 18px 0 20px; }
.tab {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--tap);
  padding: 0 14px;
  border: 1.5px solid var(--ink);
  border-left-width: 0;
  color: var(--ink);
  text-decoration: none;
  font-size: var(--text-md);
}
.tab:first-child { border-left-width: 1.5px; }
.tab:hover { background: var(--row-hover); color: var(--ink); }
.tab[aria-current='page'] { background: var(--ink); color: var(--paper); font-weight: 600; }
.tab:focus-visible { outline-offset: -4px; }
.short { display: none; }
@media (max-width: 559px) {
  .tabs { grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 14px 0 16px; }
  .tab { padding: 0 4px; font-size: 14px; }
  .long { display: none; }
  .short { display: inline; }
}
</style>

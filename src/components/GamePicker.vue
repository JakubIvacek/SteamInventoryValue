<script setup lang="ts">
import { GAMES } from '../../shared/games.js'
import { useAppLocale } from '../composables/useAppLocale'

defineProps<{ modelValue: number }>()
defineEmits<{ 'update:modelValue': [appid: number] }>()
const { t } = useAppLocale()
const games = GAMES.filter((g) => g.enabled)
</script>

<template>
  <fieldset class="picker">
    <legend>{{ t('home.gameLabel') }}</legend>
    <div class="options">
      <label v-for="g in games" :key="g.appid" class="opt">
        <input class="sr-only" type="radio" name="game" :value="g.appid" :checked="g.appid === modelValue" @change="$emit('update:modelValue', g.appid)" />
        <span class="box" aria-hidden="true">{{ g.appid === modelValue ? '×' : '' }}</span>
        {{ g.label }}
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.picker { border: 0; padding: 0; margin: 0; min-width: 0; }
legend { padding: 0; font-weight: 600; font-size: var(--text-body); }
.options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; margin-top: 4px; }
.opt { display: flex; align-items: center; gap: 12px; min-height: var(--tap); font-size: var(--text-md); cursor: pointer; }
.box { display: flex; flex: none; align-items: center; justify-content: center; width: 20px; height: 20px; border: 1.5px solid var(--ink); font: 600 15px var(--font-mono); }
.opt:has(input:focus-visible) .box { outline: 2px solid var(--ink); outline-offset: 3px; }
@media (max-width: 380px) { .options { grid-template-columns: minmax(0, 1fr); } }
</style>

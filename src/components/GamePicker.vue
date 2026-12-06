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
    <legend class="label">{{ t('home.gameLabel') }}</legend>
    <div class="options" role="radiogroup" :aria-label="t('game.picker')">
      <label v-for="g in games" :key="g.appid" class="option" :class="{ active: g.appid === modelValue }">
        <input
          class="sr-only"
          type="radio"
          name="game"
          :value="g.appid"
          :checked="g.appid === modelValue"
          @change="$emit('update:modelValue', g.appid)"
        />
        <span>{{ g.label }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.picker {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.label {
  padding: 0;
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--ink-2);
}
.options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-2);
}
.option {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  text-align: center;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-weight: var(--weight-medium);
  transition: background var(--duration-fast), border-color var(--duration-fast);
}
.option:hover { background: var(--surface-3); }
.option.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--ink);
}
.option:has(input:focus-visible) {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}
</style>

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
        <span class="sym" aria-hidden="true">{{ g.key }}</span>
        <span class="name">{{ g.label }}</span>
        <span class="tick" aria-hidden="true" />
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
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--ink-2);
}
.options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}
.option {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 2px;
  min-height: 68px;
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition:
    background var(--duration-fast),
    border-color var(--duration-fast),
    transform var(--duration-fast) var(--ease-out);
}
.option:hover { background: var(--surface-3); border-color: var(--muted); }
.option:active { transform: scale(0.985); }
.sym {
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--muted);
  transition: color var(--duration-fast);
}
.name {
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  color: var(--ink-2);
  transition: color var(--duration-fast);
}
.tick {
  position: absolute;
  top: var(--space-3);
  right: var(--space-3);
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid var(--border-control);
  transition: border-color var(--duration-fast), background var(--duration-fast), box-shadow var(--duration-normal) var(--ease-out);
}
.option.active {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  box-shadow: inset 3px 0 0 var(--accent);
}
.option.active .sym { color: var(--accent); }
.option.active .name { color: var(--ink); }
.option.active .tick {
  border-color: var(--accent);
  background: var(--accent);
  box-shadow: inset 0 0 0 3px var(--surface-2);
}
.option:has(input:focus-visible) {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}
@media (min-width: 520px) and (max-width: 959px) {
  .options { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>

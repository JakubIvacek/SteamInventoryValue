<script setup lang="ts">
import { useAppLocale } from '../composables/useAppLocale'

defineProps<{ modelValue: string; showError: boolean; disabled?: boolean }>()
defineEmits<{ 'update:modelValue': [value: string] }>()
const { t } = useAppLocale()
const examples = ['url', 'profilesUrl', 'vanity', 'steamid'] as const
</script>

<template>
  <div class="field">
    <label for="profile-input" class="label">{{ t('home.inputLabel') }}</label>
    <input
      id="profile-input"
      class="input"
      type="text"
      inputmode="url"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      maxlength="200"
      :value="modelValue"
      :disabled="disabled"
      :placeholder="t('home.inputPlaceholder')"
      :aria-invalid="showError"
      :aria-describedby="showError ? 'profile-error' : 'profile-hint'"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <p v-if="!showError" id="profile-hint" class="hint">{{ t('home.privacyHint') }}</p>
    <div v-else id="profile-error" class="error" role="alert">
      <p>{{ t('home.invalidInput') }}</p>
      <ul>
        <li v-for="ex in examples" :key="ex"><code>{{ t(`home.examples.${ex}`) }}</code></li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.label { display: block; font-weight: 600; font-size: var(--text-body); }
.input {
  display: block;
  width: 100%;
  height: 48px;
  margin-top: 6px;
  padding: 0 2px;
  border: 0;
  border-bottom: 1.5px solid var(--ink);
  border-radius: 0;
  background: transparent;
  color: var(--ink);
  font: 500 17px var(--font-mono);
}
.input:focus-visible { outline-offset: 4px; }
.input::placeholder { color: var(--muted); font-family: var(--font-body); font-weight: 400; }
.input:disabled { opacity: 0.6; }
.input[aria-invalid='true'] { border-bottom-color: var(--stamp); border-bottom-width: 2px; }
.hint { margin: 6px 0 0; font-size: 14px; color: var(--ink-2); }
.error { margin-top: 10px; padding: 10px 12px; border: 1.5px solid var(--stamp); font-size: 14px; }
.error p { margin: 0 0 6px; font-weight: 600; }
.error ul { margin: 0; padding-left: 20px; color: var(--ink-2); }
.error code { font-family: var(--font-mono); font-size: var(--text-xs); overflow-wrap: anywhere; }
</style>

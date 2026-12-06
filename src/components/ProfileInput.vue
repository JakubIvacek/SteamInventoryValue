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
.label {
  display: block;
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--ink-2);
}
.input {
  width: 100%;
  min-height: 48px;
  padding: var(--space-2) var(--space-4);
  background: var(--page);
  color: var(--ink);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--text-md);
}
.input::placeholder { color: var(--muted); }
.input[aria-invalid='true'] { border-color: var(--danger); }
.hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.error {
  margin-top: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--danger-soft);
  font-size: var(--text-sm);
}
.error p { margin: 0 0 var(--space-1); color: var(--ink); }
.error ul { margin: 0; padding-left: var(--space-5); color: var(--ink-2); }
.error code { overflow-wrap: anywhere; font-size: var(--text-sm); }
</style>

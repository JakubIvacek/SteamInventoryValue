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
    <div class="well">
      <span class="prompt" aria-hidden="true">›</span>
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
    </div>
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
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--tracking-eyebrow);
  color: var(--ink-2);
}
.well { position: relative; }
.prompt {
  position: absolute;
  left: var(--space-4);
  top: 50%;
  transform: translateY(-52%);
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  font-weight: var(--weight-medium);
  color: var(--accent);
  pointer-events: none;
  transition: transform var(--duration-normal) var(--ease-out);
}
.well:focus-within .prompt { transform: translate(2px, -52%); }
.input {
  width: 100%;
  min-height: 56px;
  padding: var(--space-2) var(--space-4) var(--space-2) calc(var(--space-4) + 1.4rem);
  background: var(--field);
  color: var(--ink);
  border: 1px solid var(--border-control);
  border-radius: var(--radius-md);
  font: inherit;
  font-family: var(--font-mono);
  font-size: var(--text-base);
  transition: border-color var(--duration-fast), box-shadow var(--duration-normal) var(--ease-out);
}
.input:hover:not(:disabled) { border-color: var(--muted); }
.input:focus-visible {
  outline: none;
  border-color: var(--focus);
  box-shadow: 0 0 0 4px var(--focus-ring);
}
.input:disabled { opacity: 0.6; }
.input::placeholder { color: var(--muted); font-family: var(--font-body); }
.input[aria-invalid='true'] { border-color: var(--danger); }
.input[aria-invalid='true']:focus-visible { box-shadow: 0 0 0 4px var(--danger-soft); }
.hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.error {
  margin-top: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--danger-border);
  border-left: 3px solid var(--danger);
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  font-size: var(--text-sm);
}
.error p { margin: 0 0 var(--space-2); color: var(--ink); }
.error ul { margin: 0; padding-left: var(--space-5); color: var(--ink-2); }
.error li::marker { color: var(--danger); }
.error code { font-family: var(--font-mono); overflow-wrap: anywhere; font-size: var(--text-xs); }
</style>

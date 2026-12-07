<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ALLOWED_APPIDS } from '../../shared/games.js'
import { useAppLocale } from '../composables/useAppLocale'
import { useProfileLookup } from '../composables/useProfileLookup'

/** Compact "check another profile" form for the results pages. Keeps the game currently on screen. */
const { t } = useAppLocale()
const route = useRoute()
const appid = computed(() => (ALLOWED_APPIDS.has(Number(route.params.appid)) ? Number(route.params.appid) : 730))
const { input, busy, error, showInvalid, submit } = useProfileLookup(appid)
const message = computed(() => (showInvalid.value ? t('home.invalidInput') : error.value ? t(`errors.${error.value.code}.title`) : ''))
</script>

<template>
  <form class="lookup" novalidate @submit.prevent="submit">
    <label for="header-profile" class="sr-only">{{ t('home.inputLabel') }}</label>
    <input
      id="header-profile"
      v-model="input"
      class="control field"
      type="text"
      inputmode="url"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      maxlength="200"
      :disabled="busy"
      :placeholder="t('home.inputPlaceholder')"
      :aria-invalid="showInvalid"
      :aria-describedby="message ? 'header-profile-msg' : undefined"
    />
    <button type="submit" class="btn" :disabled="busy">{{ busy ? t('home.resolving') : t('receipt.appraise') }}</button>
    <p v-if="message" id="header-profile-msg" class="msg" role="alert">{{ message }}</p>
  </form>
</template>

<style scoped>
.lookup { display: flex; flex-wrap: wrap; gap: 8px; flex: 1 1 380px; max-width: 520px; }
.field { flex: 1; min-width: 0; height: 44px; font: 500 15px var(--font-mono); }
.field[aria-invalid='true'] { border-color: var(--stamp); }
.msg { flex-basis: 100%; margin: 0; font-size: var(--text-sm); color: var(--stamp); }
</style>

<script setup lang="ts">
import { computed } from 'vue'
import type { SteamProfile } from '../../shared/apiTypes.js'
import { useAppLocale } from '../composables/useAppLocale'
import { safeHttpsUrl } from '../utils/safe'

const props = defineProps<{ profile: SteamProfile }>()
const { t } = useAppLocale()
const avatar = computed(() => safeHttpsUrl(props.profile.avatarUrl))
const link = computed(() => safeHttpsUrl(props.profile.profileUrl))
const initial = computed(() => (props.profile.personaName || '?').slice(0, 1).toUpperCase())
</script>

<template>
  <div class="header">
    <img v-if="avatar" class="avatar" :src="avatar" alt="" width="64" height="64" referrerpolicy="no-referrer" />
    <span v-else class="avatar fallback" aria-hidden="true">{{ initial }}</span>
    <div class="who">
      <h1>{{ profile.personaName }}</h1>
      <a v-if="link" :href="link" target="_blank" rel="noopener noreferrer">{{ t('inventory.profileLink') }}</a>
    </div>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
}
.avatar {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  flex-shrink: 0;
  object-fit: cover;
  background: var(--surface-2);
}
.fallback {
  display: grid;
  place-items: center;
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  color: var(--accent);
}
.who { min-width: 0; }
h1 {
  font-size: var(--text-lg);
  overflow-wrap: anywhere;
}
a { font-size: var(--text-sm); }
</style>

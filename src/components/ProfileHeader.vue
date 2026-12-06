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
    <div class="frame">
      <img v-if="avatar" class="avatar" :src="avatar" alt="" width="64" height="64" referrerpolicy="no-referrer" />
      <span v-else class="avatar fallback" aria-hidden="true">{{ initial }}</span>
    </div>
    <div class="who">
      <p class="id" aria-hidden="true">{{ profile.steamid }}</p>
      <h1>{{ profile.personaName }}</h1>
      <a v-if="link" :href="link" target="_blank" rel="noopener noreferrer">
        {{ t('inventory.profileLink') }}<span class="ext" aria-hidden="true">↗</span>
      </a>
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
.frame {
  padding: 3px;
  border-radius: calc(var(--radius-lg) + 3px);
  border: 1px solid var(--accent-border);
  flex-shrink: 0;
}
.avatar {
  display: block;
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  object-fit: cover;
  background: var(--surface-2);
}
.fallback {
  display: grid;
  place-items: center;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--weight-black);
  color: var(--accent);
  background: var(--accent-soft);
}
.who { min-width: 0; }
.id {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  letter-spacing: var(--tracking-wide);
  color: var(--muted);
}
h1 {
  font-size: var(--text-xl);
  letter-spacing: var(--tracking-display);
  line-height: 1.1;
  overflow-wrap: anywhere;
}
a {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: var(--tap);
  margin-block: -10px -12px;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  text-decoration: none;
}
a:hover { text-decoration: underline; }
.ext {
  font-family: var(--font-mono);
  transition: transform var(--duration-fast) var(--ease-out);
}
a:hover .ext { transform: translate(2px, -2px); }
@media (min-width: 640px) {
  h1 { font-size: var(--text-2xl); }
}
</style>

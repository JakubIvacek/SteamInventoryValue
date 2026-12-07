<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import { useAppLocale } from '../composables/useAppLocale'
import { SUPPORTED_LOCALES, persistLocale, type LocaleCode } from '../i18n'
import gb from '../assets/flags/gb.svg'
import sk from '../assets/flags/sk.svg'
import cz from '../assets/flags/cz.svg'
import de from '../assets/flags/de.svg'
import pl from '../assets/flags/pl.svg'
import es from '../assets/flags/es.svg'
import br from '../assets/flags/br.svg'
import ru from '../assets/flags/ru.svg'
import cn from '../assets/flags/cn.svg'
import jp from '../assets/flags/jp.svg'

const FLAGS: Record<LocaleCode, string> = {
  en: gb,
  sk,
  cs: cz,
  de,
  pl,
  es,
  'pt-BR': br,
  ru,
  'zh-CN': cn,
  ja: jp,
}
const TYPEAHEAD_RESET_MS = 500

const { t, locale } = useAppLocale()

const uid = useId()
const listId = `${uid}-list`
const optionId = (code: string) => `${uid}-opt-${code}`

const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLElement | null>(null)

const open = ref(false)
const activeIndex = ref(0)

const options = SUPPORTED_LOCALES
const currentIndex = computed(() => Math.max(0, options.findIndex((o) => o.code === locale.value)))
const current = computed(() => options[currentIndex.value])
const activeId = computed(() => (open.value ? optionId(options[activeIndex.value].code) : undefined))

let buffer = ''
let bufferTimer: ReturnType<typeof setTimeout> | undefined

function onDocPointerDown(e: PointerEvent) {
  if (root.value && !root.value.contains(e.target as Node)) close(false)
}

async function openList(index = currentIndex.value) {
  activeIndex.value = index
  open.value = true
  document.addEventListener('pointerdown', onDocPointerDown)
  await nextTick()
  list.value?.focus()
  scrollActive()
}

function close(returnFocus: boolean) {
  if (!open.value) return
  open.value = false
  document.removeEventListener('pointerdown', onDocPointerDown)
  clearTimeout(bufferTimer)
  buffer = ''
  if (returnFocus) button.value?.focus()
}

function select(index: number) {
  const code = options[index].code as LocaleCode
  locale.value = code
  persistLocale(code)
  close(true)
}

function scrollActive() {
  list.value
    ?.querySelector<HTMLElement>(`[id="${optionId(options[activeIndex.value].code)}"]`)
    ?.scrollIntoView({ block: 'nearest' })
}

function move(index: number) {
  activeIndex.value = index
  scrollActive()
}

function typeAhead(char: string) {
  clearTimeout(bufferTimer)
  bufferTimer = setTimeout(() => (buffer = ''), TYPEAHEAD_RESET_MS)
  buffer += char
  const matches = (i: number) =>
    options[i].label.slice(0, buffer.length).localeCompare(buffer, undefined, { sensitivity: 'base' }) === 0
  // A single character looks after the active option so repeated presses cycle; a longer buffer may keep it.
  const start = buffer.length === 1 ? activeIndex.value + 1 : activeIndex.value
  for (let n = 0; n < options.length; n++) {
    const i = (start + n) % options.length
    if (matches(i)) return move(i)
  }
}

function onButtonKeydown(e: KeyboardEvent) {
  if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
    void openList()
  }
}

function onListKeydown(e: KeyboardEvent) {
  const last = options.length - 1
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      return move(Math.min(activeIndex.value + 1, last))
    case 'ArrowUp':
      e.preventDefault()
      return move(Math.max(activeIndex.value - 1, 0))
    case 'Home':
      e.preventDefault()
      return move(0)
    case 'End':
      e.preventDefault()
      return move(last)
    case 'Enter':
      e.preventDefault()
      return select(activeIndex.value)
    case ' ':
      e.preventDefault()
      return buffer ? typeAhead(' ') : select(activeIndex.value)
    case 'Escape':
      e.preventDefault()
      return close(true)
    case 'Tab':
      return close(false)
    default:
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        typeAhead(e.key)
      }
  }
}

function onListBlur(e: FocusEvent) {
  // Focus left the widget by other means (e.g. screen reader virtual cursor); keep the page state honest.
  if (!root.value?.contains(e.relatedTarget as Node | null)) close(false)
}

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  clearTimeout(bufferTimer)
})
</script>

<template>
  <div ref="root" class="locale">
    <button
      ref="button"
      type="button"
      class="locale-btn"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-label="`${t('app.language')}: ${current.label}`"
      @click="open ? close(true) : openList()"
      @keydown="onButtonKeydown"
    >
      <span class="flag"><img :src="FLAGS[current.code as LocaleCode]" alt="" aria-hidden="true" width="24" height="18" /></span>
      <span class="label-full">{{ current.label }}</span>
      <span class="label-short" aria-hidden="true">{{ current.short }}</span>
      <span class="chevron" :class="{ up: open }" aria-hidden="true"></span>
    </button>

    <Transition name="pop">
      <ul
        v-show="open"
        :id="listId"
        ref="list"
        class="popup"
        role="listbox"
        tabindex="-1"
        :aria-label="t('app.language')"
        :aria-activedescendant="activeId"
        @keydown="onListKeydown"
        @focusout="onListBlur"
      >
        <li
          v-for="(o, i) in options"
          :id="optionId(o.code)"
          :key="o.code"
          class="option"
          :class="{ active: open && i === activeIndex, selected: o.code === locale }"
          role="option"
          :aria-selected="o.code === locale"
          @click="select(i)"
          @pointermove="activeIndex = i"
        >
          <span class="flag"><img :src="FLAGS[o.code as LocaleCode]" alt="" aria-hidden="true" width="24" height="18" /></span>
          <span class="opt-label" :lang="o.code">{{ o.label }}</span>
          <span class="check" aria-hidden="true"></span>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.locale { position: relative; display: inline-flex; min-width: 0; }

.locale-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: var(--tap);
  padding: 0 14px;
  border: 1.5px solid var(--ink);
  border-radius: 0;
  background: transparent;
  color: var(--ink);
  font: 500 15px var(--font-body);
  cursor: pointer;
  white-space: nowrap;
}
.locale-btn:hover { background: var(--row-hover); }
.label-short { display: none; }

.flag { position: relative; display: inline-flex; flex: none; width: 24px; height: 18px; overflow: hidden; }
.flag img { display: block; width: 100%; height: 100%; }
.flag::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 0 1px var(--ink); opacity: 0.25; pointer-events: none; }

.chevron {
  width: 6px;
  height: 6px;
  margin-left: 2px;
  margin-top: -3px;
  border-right: 1.5px solid var(--ink);
  border-bottom: 1.5px solid var(--ink);
  transform: rotate(45deg);
}
.chevron.up { transform: rotate(225deg); margin-top: 3px; }

.popup {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: var(--z-overlay);
  width: max-content;
  min-width: 100%;
  max-width: calc(100vw - 32px);
  max-height: min(70vh, 26rem);
  overflow-y: auto;
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--paper);
  border: 1.5px solid var(--ink);
}

.option {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: var(--tap);
  padding: 4px 14px;
  color: var(--ink);
  font-size: var(--text-md);
  cursor: pointer;
}
.option + .option { border-top: 1px solid var(--rule); }
.option.active { background: var(--row-hover); }
.popup:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.popup:focus-visible .option.active { outline: 2px solid var(--ink); outline-offset: -4px; }
.option.selected { font-weight: 600; }
.opt-label { flex: 1; min-width: 0; }

.check {
  flex: none;
  width: 6px;
  height: 11px;
  margin-inline: 4px;
  margin-top: -3px;
  border-right: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  transform: rotate(45deg);
  visibility: hidden;
}
.option.selected .check { visibility: visible; }

@media (max-width: 559px) {
  .label-full { display: none; }
  .label-short { display: inline; }
  .locale-btn { padding-inline: 12px; }
}
</style>

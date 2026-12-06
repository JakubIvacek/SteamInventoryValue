import { createI18n } from 'vue-i18n'
import en from './locales/en'
import sk from './locales/sk'
import cs from './locales/cs'
import de from './locales/de'
import pl from './locales/pl'
import es from './locales/es'
import ptBR from './locales/pt-BR'
import ru from './locales/ru'
import zhCN from './locales/zh-CN'
import ja from './locales/ja'

/** `short` is the compact label shown in the language button on narrow screens. */
export const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'sk', label: 'Slovenčina', short: 'SK' },
  { code: 'cs', label: 'Čeština', short: 'CS' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'pl', label: 'Polski', short: 'PL' },
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'pt-BR', label: 'Português (Brasil)', short: 'PT' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'zh-CN', label: '简体中文', short: '中文' },
  { code: 'ja', label: '日本語', short: 'JA' },
] as const

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]['code']

/** Our locale codes -> BCP-47 for Intl.NumberFormat / RelativeTimeFormat / PluralRules. */
const BCP47: Record<LocaleCode, string> = {
  en: 'en-US',
  sk: 'sk-SK',
  cs: 'cs-CZ',
  de: 'de-DE',
  pl: 'pl-PL',
  es: 'es-ES',
  'pt-BR': 'pt-BR',
  ru: 'ru-RU',
  'zh-CN': 'zh-CN',
  ja: 'ja-JP',
}

export const toIntlLocale = (code: LocaleCode): string => BCP47[code]

const LOCALE_KEY = 'steaminvvalue:locale'
const DEFAULT_LOCALE: LocaleCode = 'en'

function isSupportedLocale(value: string | null): value is LocaleCode {
  return SUPPORTED_LOCALES.some((l) => l.code === value)
}

/** Best supported locale for the browser's preferences: exact tag first (pt-BR), then base language (pt-PT -> pt-BR). */
export function detectLocale(preferred: readonly string[]): LocaleCode {
  for (const tag of preferred) {
    const exact = SUPPORTED_LOCALES.find((l) => l.code.toLowerCase() === tag.toLowerCase())
    if (exact) return exact.code
    const base = tag.split('-')[0].toLowerCase()
    const byBase = SUPPORTED_LOCALES.find((l) => l.code.split('-')[0].toLowerCase() === base)
    if (byBase) return byBase.code
  }
  return DEFAULT_LOCALE
}

function loadPersistedLocale(): LocaleCode {
  let stored: string | null = null
  try {
    stored = localStorage.getItem(LOCALE_KEY)
  } catch {
    // localStorage unavailable — fall through to detection.
  }
  if (isSupportedLocale(stored)) return stored
  // Detected, not persisted: only an explicit pick is remembered.
  return typeof navigator === 'undefined' ? DEFAULT_LOCALE : detectLocale(navigator.languages ?? [navigator.language])
}

export function persistLocale(code: LocaleCode) {
  try {
    localStorage.setItem(LOCALE_KEY, code)
  } catch {
    // localStorage unavailable (private mode etc.) — fine, just not remembered.
  }
}

/**
 * Maps Intl plural categories onto pipe-separated message choices.
 * 3 choices = zero | one | other; 4 choices = zero | one | few | many (cs, pl, ru, sk).
 */
function intlPluralRule(bcp47: string) {
  const rules = new Intl.PluralRules(bcp47)
  return (choice: number, choicesLength: number): number => {
    if (choice === 0) return 0
    const category = rules.select(choice)
    if (category === 'one') return Math.min(1, choicesLength - 1)
    if (category === 'few' && choicesLength >= 4) return 2
    return choicesLength - 1
  }
}

export const i18n = createI18n({
  legacy: false,
  locale: loadPersistedLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { en, sk, cs, de, pl, es, 'pt-BR': ptBR, ru, 'zh-CN': zhCN, ja },
  pluralRules: Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l.code, intlPluralRule(BCP47[l.code])])),
})

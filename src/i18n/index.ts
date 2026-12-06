import { createI18n } from 'vue-i18n'
import en from './locales/en'
import sk from './locales/sk'

export const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'sk', label: 'Slovenčina' },
] as const

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]['code']

/** Our locale codes -> BCP-47 for Intl.NumberFormat / RelativeTimeFormat. */
const BCP47: Record<LocaleCode, string> = {
  en: 'en-US',
  sk: 'sk-SK',
}

export const toIntlLocale = (code: LocaleCode): string => BCP47[code]

const LOCALE_KEY = 'steaminvvalue:locale'
const DEFAULT_LOCALE: LocaleCode = 'en'

function isSupportedLocale(value: string | null): value is LocaleCode {
  return SUPPORTED_LOCALES.some((l) => l.code === value)
}

function loadPersistedLocale(): LocaleCode {
  try {
    const stored = localStorage.getItem(LOCALE_KEY)
    return isSupportedLocale(stored) ? stored : DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

export function persistLocale(code: LocaleCode) {
  try {
    localStorage.setItem(LOCALE_KEY, code)
  } catch {
    // localStorage unavailable (private mode etc.) — fine, just not remembered.
  }
}

export const i18n = createI18n({
  legacy: false,
  locale: loadPersistedLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { en, sk },
  // Slovak has three plural forms: 1 | 2-4 | 5+ (the default rule would map 2 and 5 to the same form).
  pluralRules: {
    sk: (choice, choicesLength) => {
      if (choicesLength !== 4) return choice === 1 ? 0 : 1
      if (choice === 0) return 0
      if (choice === 1) return 1
      return choice >= 2 && choice <= 4 ? 2 : 3
    },
  },
})

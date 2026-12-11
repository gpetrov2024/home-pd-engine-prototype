import { createContext, use, useCallback } from 'react'

/**
 * LANGUAGE (assigned to Grace, platform)
 *
 * MyPD can be read in English or Spanish. The choice lives in the session store
 * and is provided to the patient area by LanguageProvider; everywhere else
 * (clinic, Vantive, presenter screens) the context default keeps English.
 *
 * Copy sits beside its English twin as `t('English', 'Español')`, so a reviewer
 * sees both lines together. Spanish uses "usted" throughout.
 */

export type Language = 'en' | 'es'

export const LANGUAGES: readonly Language[] = ['en', 'es']

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.includes(value as Language)

/** The language's own name, for the switch ("Español" is shown to an English reader). */
export const LANGUAGE_NAME: Record<Language, string> = { en: 'English', es: 'Español' }

export const LanguageContext = createContext<Language>('en')

export const useLanguage = (): Language => use(LanguageContext)

/** Picks the line for a language. For pure content functions that take `lang`. */
export const tr = (lang: Language, en: string, es: string) => (lang === 'es' ? es : en)

export type Translate = (en: string, es: string) => string

/** `const t = useT()`, then `t('Supplies', 'Suministros')`. */
export function useT(): Translate {
  const lang = useLanguage()
  return useCallback((en: string, es: string) => (lang === 'es' ? es : en), [lang])
}

const INTL_LOCALE: Record<Language, string> = { en: 'en-US', es: 'es-US' }

const formatters = new Map<string, Intl.DateTimeFormat>()

/**
 * A calendar date (yyyy-mm-dd) in the reader's language. Formatted at midday UTC
 * so a time zone never moves it to the day before. Spanish month and day names
 * come out lower case ("vie, 10 jul"), so the first letter is raised: these
 * dates start labels and sentences.
 */
export function formatDate(lang: Language, date: string, options: Intl.DateTimeFormatOptions) {
  const key = `${lang}|${JSON.stringify(options)}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(INTL_LOCALE[lang], { ...options, timeZone: 'UTC' })
    formatters.set(key, f)
  }
  return capitalize(f.format(new Date(`${date}T12:00:00Z`)))
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

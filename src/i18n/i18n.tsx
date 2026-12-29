import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { readPref, writePref } from '../storage/prefs'
import {
  formatDay,
  formatDecimal,
  formatEuros,
  formatMonth,
  formatMonthName,
  formatShare,
  LOCALES,
  parseEuros,
  type DayStyle,
  type Locale,
} from './format'
import { en } from './en'
import { fr, type Messages } from './fr'

const messages: Record<Locale, Messages> = { 'fr-FR': fr, 'en-GB': en }

const capitalize = (text: string, locale: Locale) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)

function make(locale: Locale, setLocale: (locale: Locale) => void) {
  return {
    t: messages[locale],
    locale,
    setLocale,
    euros: (cents: number) => formatEuros(cents, locale),
    parse: (text: string) => parseEuros(text, locale),
    share: (share: number) => formatShare(share, locale),
    decimal: (value: number) => formatDecimal(value, locale),
    /** « septembre 2026 », pour une phrase. */
    month: (key: string) => formatMonth(key, locale),
    /** « Septembre 2026 », pour un titre. */
    monthTitle: (key: string) => capitalize(formatMonth(key, locale), locale),
    /** « septembre » */
    monthName: (key: string, style?: 'long' | 'short') => formatMonthName(key, locale, style),
    /** « Septembre » */
    monthNameTitle: (key: string) => capitalize(formatMonthName(key, locale), locale),
    /** « 5 janvier », ou un autre style de `formatDay`. */
    day: (key: string, style?: DayStyle) => formatDay(key, locale, style),
    /** « Lundi 5 janvier » */
    dayTitle: (key: string) => capitalize(formatDay(key, locale, 'week'), locale),
  }
}

const I18n = createContext(make('fr-FR', () => {}))

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState(() => readPref('locale', LOCALES, 'fr-FR'))
  const setLocale = useCallback((next: Locale) => {
    writePref('locale', next)
    setState(next)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale.slice(0, 2)
  }, [locale])

  const value = useMemo(() => make(locale, setLocale), [locale, setLocale])
  return <I18n.Provider value={value}>{children}</I18n.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useI18n = () => useContext(I18n)

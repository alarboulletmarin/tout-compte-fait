// Formatage et lecture des montants ; tout est en centimes entiers.

export type Locale = 'fr-FR' | 'en-GB'

export const LOCALES: readonly Locale[] = ['fr-FR', 'en-GB']

export function formatEuros(cents: number, locale: Locale): string {
  // Espace fine insécable → insécable : Geist n'a pas de glyphe pour U+202F
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' })
    .format(cents / 100)
    .replace(/\u202f/g, '\u00a0')
}

/** 0,5414 → « 54,1 % » */
export function formatShare(share: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
    .format(share)
    .replace(/\u202f/g, '\u00a0')
}

/** Les parts en pourcentage à une décimale, qui font 100 pile : [54,1 ; 45,9]. Plus fort reste. */
export function sharePercents(shares: readonly number[]): number[] {
  const raw = shares.map((s) => s * 1000)
  const leftover = 1000 - raw.reduce((sum, r) => sum + Math.floor(r), 0)
  const bumped = new Set(
    raw
      .map((r, i) => ({ i, frac: r - Math.floor(r) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i)
      .slice(0, leftover)
      .map(({ i }) => i),
  )
  return raw.map((r, i) => (Math.floor(r) + (bumped.has(i) ? 1 : 0)) / 10)
}

export function formatDecimal(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}

/**
 * Lit un montant saisi : « 1 431,29 € », « 1431.29 », « 45 », et en anglais « €1,431.29 ».
 * Renvoie des centimes, ou null si le texte n'est pas un montant. Sans passer par les flottants.
 */
export function parseEuros(text: string, locale: Locale = 'fr-FR'): number | null {
  let compact = text.replace(/[\s\u00a0\u202f€]/g, '')
  // En anglais, la virgule sépare les milliers (1,431.29) ; ailleurs, « 45,50 » reste une décimale
  compact =
    locale === 'en-GB' && /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(compact)
      ? compact.replace(/,/g, '')
      : compact.replace(',', '.')
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(compact)
  if (!match) return null
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}

/** « 2026-09 » → « septembre 2026 » / « September 2026 », à la date locale. */
export function formatMonth(key: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(Number(key.slice(0, 4)), Number(key.slice(5)) - 1, 1),
  )
}

const localDate = (day: string) =>
  new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10) || 1))

/** Mois seul (« janvier »), ou abrégé (« janv. »), d'une clé « AAAA-MM ». */
export const formatMonthName = (key: string, locale: Locale, style: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(locale, { month: style }).format(localDate(key))

const DAY_STYLES = {
  /** « 5 janvier » */
  short: { day: 'numeric', month: 'long' },
  /** « lundi 5 janvier » */
  week: { weekday: 'long', day: 'numeric', month: 'long' },
  /** « lundi 5 » */
  weekday: { weekday: 'long', day: 'numeric' },
  /** « 5 janvier 2027 » */
  full: { day: 'numeric', month: 'long', year: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>

export type DayStyle = keyof typeof DAY_STYLES

/** Un jour « AAAA-MM-JJ », à la date locale ; en français, le premier s'écrit « 1er ». */
export function formatDay(day: string, locale: Locale, style: DayStyle = 'short'): string {
  if (locale === 'en-GB' && style === 'weekday') {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(localDate(day))
    return `${weekday} ${Number(day.slice(8))}`
  }
  const text = new Intl.DateTimeFormat(locale, DAY_STYLES[style]).format(localDate(day))
  return locale === 'fr-FR'
    ? text.replace(/(^| )1( |$)/, (_, before: string, after: string) => `${before}1er${after}`)
    : text
}

// Un montant tel que formatEuros l'écrit : « 1 431,29 € » ou « €1,431.29 »
const AMOUNT = /(€\d{1,3}(?:,\d{3})*\.\d{2}|\d{1,3}(?:\u00a0\d{3})*,\d{2}\u00a0€)/

/** Découpe un texte : les morceaux d'indice impair sont ses montants. */
export const splitAmounts = (text: string): string[] => text.split(AMOUNT)

import type { AppData } from '../domain/data'
import { MONTH_KEY, sortedMonths } from '../domain/history'
import { monthOfDay } from '../domain/schedule'
import type { Day } from '../domain/types'

/** Les mois consultables : du premier gardé à la fin de l'année prochaine. */
export function monthRange(data: AppData, today: Day): { first: string; last: string } {
  const now = monthOfDay(today)
  return { first: sortedMonths(data.history)[0] ?? now, last: `${Number(now.slice(0, 4)) + 1}-12` }
}

/** Le mois vient de l'adresse : absent, il vaut le mois courant ; hors limites, null. */
export function readMonth(data: AppData, today: Day, month: string | undefined): string | null {
  if (month === undefined) return monthOfDay(today)
  const { first, last } = monthRange(data, today)
  return MONTH_KEY.test(month) && month >= first && month <= last ? month : null
}

/** Le mois courant garde l'adresse la plus simple. */
export const monthHref = (month: string, today: Day): string =>
  month === monthOfDay(today) ? '/' : `/month/${month}`

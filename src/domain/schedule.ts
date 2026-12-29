import type { AppData } from './data'
import { MONTHS } from './split'
import type { Charge, ChargeTerms, Day, Frequency } from './types'

// Les mois sont des clés « AAAA-MM », les jours des clés « AAAA-MM-JJ » : aucun fuseau horaire en jeu.

const pad = (n: number) => String(n).padStart(2, '0')

/** Le jour à l'horloge locale de l'appareil ; `now` sert aux tests. */
export const dayOf = (now = new Date()): Day =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

export const monthOfDay = (day: Day): string => day.slice(0, 7)
export const dayNumber = (day: Day) => Number(day.slice(8))

/** Rang absolu d'un mois : la différence de deux rangs est un nombre de mois. */
const rank = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1

export const addMonths = (month: string, n: number): string => {
  const r = rank(month) + n
  return `${Math.floor(r / 12)}-${pad((r % 12) + 1)}`
}

const daysIn = (month: string) =>
  new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()

/** Le jour `n` du mois, ou son dernier jour s'il est plus court : le 31 tombe le 28 février. */
export const dayIn = (month: string, n: number): Day =>
  `${month}-${pad(Math.min(n, daysIn(month)))}`

const DAY_KEY = /^2\d{3}-(0[1-9]|1[0-2])-\d{2}$/

/** Un vrai jour, de 2000 à 2999 : « 2027-02-30 » est refusé. */
export const isDay = (text: string): boolean =>
  DAY_KEY.test(text) && dayNumber(text) >= 1 && dayNumber(text) <= daysIn(monthOfDay(text))

/** Le jour où la charge est prélevée ce mois-là ; null si elle ne tombe pas, ou n'a pas de date. */
export function occurrenceIn(charge: ChargeTerms, month: string): Day | null {
  if (!charge.due) return null
  const elapsed = rank(month) - rank(monthOfDay(charge.due))
  if (elapsed < 0 || elapsed % MONTHS[charge.frequency] !== 0) return null
  return dayIn(month, dayNumber(charge.due))
}

/** Le premier prélèvement à partir de ce jour, ou null sans date. */
export function nextOccurrence(charge: ChargeTerms, from: Day): Day | null {
  if (!charge.due) return null
  if (charge.due >= from) return charge.due
  const start = monthOfDay(from)
  for (let i = 0; i <= 12; i++) {
    const day = occurrenceIn(charge, addMonths(start, i))
    if (day && day >= from) return day
  }
  return null
}

/**
 * La date à garder pour un « prochain prélèvement » saisi. À moins d'une période d'ici, la charge
 * court déjà : on remonte à un prélèvement passé, et elle compte tout de suite. Au-delà, elle n'a
 * pas commencé : la date reste telle quelle (voir `startMonth`).
 */
export function anchorDue(next: Day, frequency: Frequency, today: Day): Day {
  const period = MONTHS[frequency]
  if (next > dayIn(addMonths(monthOfDay(today), period), dayNumber(today))) return next
  return anchorPast(next, frequency, today)
}

/** Un prélèvement passé (ou du jour) sur le même rythme : la charge court déjà. */
export function anchorPast(next: Day, frequency: Frequency, today: Day): Day {
  const period = MONTHS[frequency]
  const n = dayNumber(next)
  let month = monthOfDay(next)
  // Un mois trop court pour ce jour ferait oublier le 31 : on remonte plus loin
  while (`${month}-${pad(n)}` > today || daysIn(month) < n) month = addMonths(month, -period)
  return dayIn(month, n)
}

/** Pour une charge mensuelle, le jour du mois suffit. */
export function anchorDayOfMonth(day: number, today: Day): Day {
  let month = monthOfDay(today)
  while (`${month}-${pad(day)}` > today || daysIn(month) < day) month = addMonths(month, -1)
  return dayIn(month, day)
}

/**
 * La charge avec ses nouvelles conditions, tout de suite ou dès le mois `from`.
 * Tout de suite, un changement déjà prévu reste prévu ; plus tard, il est remplacé.
 */
export function changeTerms(charge: Charge, terms: ChargeTerms, from: string | null): Charge {
  const { id, label, categoryId, planned } = charge
  if (from) {
    const current = termsOf(charge)
    return { id, label, categoryId, ...current, planned: { ...termsOf(terms), from } }
  }
  return withDue(
    { id, label, categoryId, ...termsOf(terms), ...(planned && { planned }) },
    terms.due,
  )
}

/** Change la date, y compris celle du changement prévu s'il garde la même fréquence. */
export function withDue(charge: Charge, due: Day | undefined): Charge {
  const { id, label, categoryId, planned } = charge
  const next: Charge = { id, label, categoryId, ...termsOf({ ...charge, due }) }
  if (!planned) return next
  if (planned.frequency !== charge.frequency) return { ...next, planned }
  return { ...next, planned: { ...termsOf({ ...planned, due }), from: planned.from } }
}

/** Le premier mois où la charge compte : celui où l'on met de côté pour le premier prélèvement. */
const startMonth = (charge: ChargeTerms): string | null =>
  charge.due ? addMonths(monthOfDay(charge.due), 1 - MONTHS[charge.frequency]) : null

/** Le premier mois où la charge compte, s'il est après `month` ; null si elle compte déjà. */
export function startsAfter(charge: ChargeTerms, month: string): string | null {
  const start = startMonth(charge)
  return start && start > month ? start : null
}

/** Les conditions seules, sans clé `due` quand la date manque. */
const termsOf = ({ amount, frequency, paidFrom, due }: ChargeTerms): ChargeTerms => ({
  amount,
  frequency,
  paidFrom,
  ...(due && { due }),
})

/** Même poids dans les virements ? La date n'y change rien. */
export const sameTerms = (a: ChargeTerms, b: ChargeTerms): boolean =>
  a.amount === b.amount && a.frequency === b.frequency && a.paidFrom === b.paidFrom

/** Applique les changements prévus arrivés à échéance. */
export const settleCharges = (charges: readonly Charge[], month: string): Charge[] =>
  charges.map((charge) => {
    if (!charge.planned || charge.planned.from > month) return charge
    const { id, label, categoryId, planned } = charge
    return { id, label, categoryId, ...termsOf(planned) }
  })

/** Les charges qui comptent ce mois-là, aux conditions de ce mois, sans leurs changements prévus. */
export const chargesIn = (charges: readonly Charge[], month: string): Charge[] =>
  settleCharges(charges, month).flatMap((charge) => {
    if (startsAfter(charge, month)) return []
    const { id, label, categoryId } = charge
    return charge.planned ? [{ id, label, categoryId, ...termsOf(charge) }] : [charge]
  })

/** Un prélèvement du mois ; `day` null pour une charge mensuelle sans date. */
export interface Fall {
  charge: Charge
  day: Day | null
}

/**
 * Ce qui est prélevé dans le mois, par jour, puis les mensuelles sans date. Une trimestrielle ou une
 * annuelle sans date n'y figure pas : on ne sait pas quand elle tombe. `charges` vient de `chargesIn`.
 */
export function fallsIn(charges: readonly Charge[], month: string): Fall[] {
  const falls = charges.flatMap((charge): Fall[] => {
    const day = occurrenceIn(charge, month)
    return day || (!charge.due && charge.frequency === 'monthly') ? [{ charge, day }] : []
  })
  return falls.sort((a, b) => {
    if (a.day === b.day) return 0
    return a.day === null || (b.day !== null && a.day > b.day) ? 1 : -1
  })
}

export const totalOf = (falls: readonly Fall[]): number =>
  falls.reduce((sum, f) => sum + f.charge.amount, 0)

/** Le jour avant lequel virer : le premier prélèvement daté du joint. */
export const deadline = (falls: readonly Fall[]): Day | null =>
  falls.find((f) => f.day && f.charge.paidFrom === 'joint')?.day ?? null

/** L'argent mis de côté sur le joint pour ses charges trimestrielles et annuelles. */
export interface Reserve {
  /** Celles qui tombent ce mois-ci : ce qui est déjà mis de côté, et depuis quel mois. */
  falling: { charge: Charge; saved: number; since: string }[]
  /** Celles qui tombent plus tard, et ce que les virements du mois mettent de côté pour elles. */
  waiting: { charge: Charge; next: Day | null }[]
  waitingAmount: number
}

/**
 * `charges` : celles du mois, venues de `chargesIn`. « Mis de côté » compte les mois que l'app
 * connaît (historique, puis projection) : une annuelle ajoutée en cours de route n'aura pas tout.
 */
export function reserveIn(data: AppData, charges: readonly Charge[], month: string): Reserve {
  const reserve: Reserve = { falling: [], waiting: [], waitingAmount: 0 }
  // En douzièmes de centime, comme computeSplit : un seul arrondi, à la fin
  let waiting = 0
  for (const charge of charges) {
    const period = MONTHS[charge.frequency]
    if (period === 1 || charge.paidFrom !== 'joint') continue
    if (occurrenceIn(charge, month)) {
      const { twelfths, since } = savedFor(data, charge.id, period, month)
      const saved = Math.min(charge.amount, Math.round(twelfths / 12))
      reserve.falling.push({ charge, saved, since })
    } else {
      waiting += charge.amount * (12 / period)
      reserve.waiting.push({ charge, next: nextOccurrence(charge, `${month}-01`) })
    }
  }
  return { ...reserve, waitingAmount: Math.round(waiting / 12) }
}

/**
 * Ce qui manquera au premier prélèvement d'une charge ajoutée ce mois-ci : 120 € par an ajoutés en
 * janvier pour octobre, dix mois à 10 €, il manque 20 €. Zéro si tout le temps d'une période reste.
 */
export function firstShortfall(charge: ChargeTerms, next: Day, month: string): number {
  const period = MONTHS[charge.frequency]
  const months = Math.min(period, rank(monthOfDay(next)) - rank(month) + 1)
  return charge.amount - Math.round((charge.amount * Math.max(0, months)) / period)
}

/** Remonte d'une période au plus, tant que la charge est connue et payée par le joint. */
function savedFor(data: AppData, id: string, period: number, month: string) {
  const months = Object.keys(data.history).sort()
  const [first = month, last = month] = [months[0], months.at(-1)]
  let twelfths = 0
  let since = month
  for (let i = 0; i < period; i++) {
    const m = addMonths(month, -i)
    if (m < first) break
    const known = m > last ? data.charges : (data.history[m]?.charges ?? [])
    const charge = chargesIn(known, m).find((c) => c.id === id)
    if (!charge || charge.paidFrom !== 'joint') break
    twelfths += charge.amount * (12 / MONTHS[charge.frequency])
    since = m
  }
  return { twelfths, since }
}

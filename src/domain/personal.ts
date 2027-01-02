import { at } from './at'
import type { Done } from './data'
import { addMonths, dayNumber, deadline, fallsIn } from './schedule'
import { MONTHS, transferOf, type Reimbursement, type Split } from './split'
import { memberAccount } from './types'
import type { Charge, Frequency, Household } from './types'

/**
 * « Mes comptes » : les comptes d'une seule personne du foyer, sur son appareil.
 * Un mouvement va d'un compte à un autre, ou de ou vers l'extérieur ; ce qu'il est (dépense,
 * épargne, placement) se déduit du compte d'arrivée. Rien n'est ressaisi du foyer : le revenu,
 * les charges payées et le virement au joint viennent des données partagées.
 */
export type PersonalAccountKind = 'current' | 'savings' | 'investment'

export interface PersonalAccount {
  id: string
  name: string
  kind: PersonalAccountKind
}

/** Revenu : `from` null. Dépense : `to` null. Sinon, un virement entre deux comptes. */
export interface Move {
  id: string
  label: string
  amount: number
  frequency: Frequency
  from: string | null
  to: string | null
  /** Jour du mois, pour un mouvement mensuel. */
  day?: number
}

export interface Goal {
  id: string
  name: string
  monthly: number
  /** « AAAA-MM », compris. */
  from: string
  to: string
  /** Les comptes dont les virements comptent. */
  accounts: string[]
  /** Ce qui a vraiment été mis de côté un mois, quand on le corrige à la main. */
  actual?: Record<string, number>
}

export interface Personal {
  /** À qui sont ces comptes : l'id d'un membre du foyer. */
  owner: string
  /** Le compte courant qui reçoit le revenu et alimente les autres. */
  main: string
  accounts: PersonalAccount[]
  moves: Move[]
  /** Le compte qui paie une charge du foyer, par id de charge ; absent : le compte principal. */
  routes: Record<string, string>
  goals: Goal[]
  /** Virements marqués comme faits : par mois, puis par « compte>compte ». */
  done: Record<string, Record<string, Done>>
}

export const initialPersonal = (owner: string, name: string): Personal => {
  const id = crypto.randomUUID()
  return {
    owner,
    main: id,
    accounts: [{ id, name, kind: 'current' }],
    moves: [],
    routes: {},
    goals: [],
    done: {},
  }
}

export const transferKey = (from: string, to: string): string => `${from}>${to}`

/** Un virement à faire entre deux de ses comptes. */
export interface Transfer {
  from: string
  to: string
  amount: number
  /** La part calculée pour couvrir ce qui part du compte d'arrivée ; 0 si tout est décidé. */
  auto: number
  /** Jour du mois avant lequel virer. */
  day: number | null
  /** Ce qu'il finance. */
  labels: string[]
}

/** Le virement au foyer : au joint, et directement à ceux qui avancent plus que leur part. */
export interface HouseholdTransfer {
  amount: number
  toJoint: number
  direct: readonly Reimbursement[]
  day: number | null
}

export interface Plan {
  /** Revenu du foyer et autres revenus. */
  income: number
  /** Le revenu net manque dans le foyer : tout ce qui suit est incomplet. */
  incomeMissing: boolean
  household: HouseholdTransfer
  /** Ce que les autres lui remboursent, quand il avance plus que sa part. */
  received: number
  /** Sa part des charges du foyer, et ce qu'il en paie déjà depuis ses comptes. */
  due: number
  paid: number
  transfers: Transfer[]
  spending: number
  savings: number
  investments: number
  /** income − due − spending − savings − investments, au centime près. Négatif : il manque. */
  rest: number
  /** Ce qui reste sur chaque compte courant, par id ; la somme vaut `rest`. */
  left: Record<string, number>
}

/** Le compte qui paie cette charge du foyer. Un compte disparu rend la main au principal. */
export const routeOf = (personal: Personal, chargeId: string): string => {
  const id = personal.routes[chargeId]
  const known = personal.accounts.some((a) => a.id === id && a.kind === 'current')
  return id !== undefined && known ? id : personal.main
}

/** Les charges du foyer que le propriétaire paie lui-même. */
export const ownCharges = (personal: Personal, charges: readonly Charge[]): Charge[] =>
  charges.filter((c) => c.paidFrom === memberAccount(personal.owner))

// En douzièmes de centime, comme computeSplit : un seul arrondi par total
const twelfths = (items: readonly { amount: number; frequency: Frequency }[]): number =>
  items.reduce((sum, { amount, frequency }) => sum + amount * (12 / MONTHS[frequency]), 0)
const monthly = (items: readonly { amount: number; frequency: Frequency }[]): number =>
  Math.round(twelfths(items) / 12)

/** Ce que pèse un mouvement par mois, arrondi : pour l'affichage d'une ligne. */
export const monthlyMove = (move: Move): number => monthly([move])

const earliest = (days: readonly (number | null | undefined)[]): number | null => {
  const known = days.filter((d): d is number => typeof d === 'number')
  return known.length > 0 ? Math.min(...known) : null
}

/**
 * Le mois du propriétaire. `charges` vient de `chargesIn`, `split` de `computeSplit` sur les mêmes.
 * null si le propriétaire n'est plus dans le foyer.
 */
export function planOf(
  personal: Personal,
  household: Household,
  charges: readonly Charge[],
  split: Split,
  month: string,
): Plan | null {
  const index = household.members.findIndex((m) => m.id === personal.owner)
  if (index === -1) return null
  const { accounts, moves, main } = personal
  const kindOf = new Map(accounts.map((a) => [a.id, a.kind]))
  const salary = at(household.members, index).income
  const mine = ownCharges(personal, charges)
  const falls = fallsIn(charges, month)

  const transfers: Transfer[] = []
  const left: Record<string, number> = {}
  // Les autres comptes courants : le principal leur vire ce qui leur manque, ni plus ni moins
  for (const account of accounts) {
    if (account.kind !== 'current' || account.id === main) continue
    const routed = mine.filter((c) => routeOf(personal, c.id) === account.id)
    const out = moves.filter((m) => m.from === account.id)
    const into = moves.filter((m) => m.to === account.id)
    const need = Math.round((twelfths(routed) + twelfths(out) - twelfths(into)) / 12)
    left[account.id] = Math.max(0, -need)
    if (need <= 0) continue
    const days = falls.flatMap((f) =>
      f.day && routed.includes(f.charge) ? [dayNumber(f.day)] : [],
    )
    transfers.push({
      from: main,
      to: account.id,
      amount: need,
      auto: need,
      day: earliest([...days, ...out.map((m) => m.day)]),
      labels: [...routed, ...out].map((x) => x.label),
    })
  }
  // Les virements décidés : un seul par couple de comptes
  const pairs = new Map<string, Move[]>()
  for (const move of moves) {
    if (move.from === null || move.to === null) continue
    const key = transferKey(move.from, move.to)
    pairs.set(key, [...(pairs.get(key) ?? []), move])
  }
  for (const [key, group] of pairs) {
    const { from, to } = at(group, 0)
    if (from === null || to === null) continue
    const existing = transfers.find((t) => transferKey(t.from, t.to) === key)
    const labels = group.map((m) => m.label)
    const day = earliest(group.map((m) => m.day))
    if (existing) {
      existing.amount += monthly(group)
      existing.labels = [...new Set([...existing.labels, ...labels])]
      existing.day = earliest([existing.day, day])
    } else {
      transfers.push({ from, to, amount: monthly(group), auto: 0, day, labels })
    }
  }

  const reached = (kind: PersonalAccountKind) =>
    monthly(moves.filter((m) => m.from !== null && m.to !== null && kindOf.get(m.to) === kind))
  const income = (salary ?? 0) + monthly(moves.filter((m) => m.from === null))
  const spending = monthly(moves.filter((m) => m.to === null))
  const savings = reached('savings')
  const investments = reached('investment')
  const due = at(split.due, index)
  const rest = income - due - spending - savings - investments
  // Le principal porte le solde : la somme des restes fait toujours `rest`, arrondis compris
  left[main] = rest - Object.values(left).reduce((sum, n) => sum + n, 0)

  const before = deadline(falls)
  return {
    income,
    incomeMissing: !salary,
    household: {
      amount: transferOf(split, index),
      toJoint: at(split.toJoint, index),
      direct: split.reimbursements.filter((r) => r.from === index),
      day: before ? dayNumber(before) : null,
    },
    received: split.reimbursements
      .filter((r) => r.to === index)
      .reduce((sum, r) => sum + r.amount, 0),
    due,
    paid: at(split.paid, index),
    transfers,
    spending,
    savings,
    investments,
    rest,
    left,
  }
}

/** Marque un virement entre ses comptes comme fait, ou retire la marque (null). */
export function markTransfer(
  personal: Personal,
  month: string,
  key: string,
  mark: Done | null,
): Personal {
  const marks = Object.fromEntries(
    Object.entries(personal.done[month] ?? {}).filter(([k]) => k !== key),
  )
  if (mark) marks[key] = mark
  const done = Object.fromEntries(Object.entries(personal.done).filter(([m]) => m !== month))
  if (Object.keys(marks).length > 0) done[month] = marks
  return { ...personal, done }
}

export interface GoalMonth {
  month: string
  /** null : rien de noté pour ce mois. */
  saved: number | null
}

export interface GoalProgress {
  months: GoalMonth[]
  saved: number
  target: number
  /** Ce que les virements prévus mettent de côté chaque mois. */
  planned: number
  /** Les mois qui restent pour épargner, celui-ci compris tant que rien n'y est noté. */
  open: number
  /** Ce qu'il faut mettre de côté chaque mois restant pour finir à temps, arrondi au-dessus. */
  pace: number
  /** Où mènent les virements prévus, à la fin de la période. */
  projected: number
}

/** Les mois d'une période, bornes comprises ; vide si elle est à l'envers. */
export function monthsBetween(from: string, to: string): string[] {
  const months: string[] = []
  for (let m = from; m <= to; m = addMonths(m, 1)) months.push(m)
  return months
}

export function goalProgress(personal: Personal, goal: Goal, now: string): GoalProgress {
  const savedIn = (month: string): number | null => {
    const fixed = goal.actual?.[month]
    if (fixed !== undefined) return fixed
    const marks = Object.entries(personal.done[month] ?? {}).filter(([key]) =>
      goal.accounts.includes(key.slice(key.indexOf('>') + 1)),
    )
    return marks.length > 0 ? marks.reduce((sum, [, d]) => sum + d.amount, 0) : null
  }
  const months = monthsBetween(goal.from, goal.to).map((month) => ({
    month,
    saved: savedIn(month),
  }))
  const saved = months.reduce((sum, m) => sum + (m.saved ?? 0), 0)
  const target = goal.monthly * months.length
  const open = months.filter((m) => m.month >= now && m.saved === null).length
  const planned = monthly(
    personal.moves.filter((m) => m.from !== null && m.to !== null && goal.accounts.includes(m.to)),
  )
  return {
    months,
    saved,
    target,
    planned,
    open,
    pace: open > 0 ? Math.ceil(Math.max(0, target - saved) / open) : 0,
    projected: saved + planned * open,
  }
}

/** Supprime un compte avec ses mouvements. Le principal ne se supprime pas : on en change d'abord. */
export function removeAccount(personal: Personal, id: string): Personal {
  if (id === personal.main) throw new RangeError('removeAccount : compte principal')
  return {
    ...personal,
    accounts: personal.accounts.filter((a) => a.id !== id),
    moves: personal.moves.filter((m) => m.from !== id && m.to !== id),
    routes: Object.fromEntries(Object.entries(personal.routes).filter(([, a]) => a !== id)),
    goals: personal.goals.map((g) => ({ ...g, accounts: g.accounts.filter((a) => a !== id) })),
  }
}

/** Le compte sert-il déjà ? Son type ne peut alors plus changer. */
export const accountInUse = (personal: Personal, id: string): boolean =>
  personal.main === id ||
  personal.moves.some((m) => m.from === id || m.to === id) ||
  Object.values(personal.routes).includes(id) ||
  personal.goals.some((g) => g.accounts.includes(id))

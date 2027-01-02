import type { Done } from '../domain/data'
import { MONTH_KEY } from '../domain/history'
import type { Goal, Move, Personal, PersonalAccount, PersonalAccountKind } from '../domain/personal'
import {
  cents,
  day,
  fail,
  FREQUENCIES,
  isObject,
  list,
  oneOf,
  record,
  text,
  unique,
} from './schema'

// « Mes comptes » ont leur propre version : ils évoluent sans toucher au format du foyer.
export const PERSONAL_VERSION = 1

const KINDS: readonly PersonalAccountKind[] = ['current', 'savings', 'investment']

export interface StoredPersonal {
  schemaVersion: number
  data: unknown
}

export const storePersonal = (personal: Personal): StoredPersonal => ({
  schemaVersion: PERSONAL_VERSION,
  data: validatePersonal(personal),
})

/** Lit ce que `storePersonal` a écrit, sur l'appareil ou dans un export. */
export function readPersonal(input: unknown): Personal {
  const stored = record(input, 'personal', ['schemaVersion', 'data'])
  if (stored.schemaVersion !== PERSONAL_VERSION) {
    fail('personal', `schemaVersion non prise en charge : ${String(stored.schemaVersion)}`)
  }
  return validatePersonal(stored.data)
}

/**
 * Validation stricte, comme pour le foyer. Deux liens restent libres, car le foyer change de son
 * côté et peut être annulé : `owner` (membre retiré) et les clés de `routes` (charge supprimée).
 */
export function validatePersonal(input: unknown): Personal {
  const p = record(input, 'personal', [
    'owner',
    'main',
    'accounts',
    'moves',
    'routes',
    'goals',
    'done',
  ])
  const accounts = list(p.accounts, 'personal.accounts').map((a, i) =>
    account(a, `personal.accounts[${i}]`),
  )
  unique(accounts, 'personal.accounts')
  const kinds = new Map(accounts.map((a) => [a.id, a.kind]))
  const main = text(p.main, 'personal.main')
  if (kinds.get(main) !== 'current') fail('personal.main', 'compte courant attendu')

  const known = (id: string, where: string) => {
    if (!kinds.has(id)) fail(where, `compte inconnu « ${id} »`)
    return id
  }
  const current = (id: string, where: string) => {
    if (kinds.get(id) !== 'current') fail(where, `compte courant attendu, reçu « ${id} »`)
    return id
  }

  const moves = list(p.moves, 'personal.moves').map((m, i) => {
    const where = `personal.moves[${i}]`
    const mv = move(m, where)
    // Un revenu arrive sur un compte courant, et l'argent ne part que d'un compte courant
    if (mv.from !== null) current(mv.from, `${where}.from`)
    if (mv.to !== null) (mv.from === null ? current : known)(mv.to, `${where}.to`)
    if (mv.from === mv.to) fail(where, 'deux comptes différents attendus')
    return mv
  })
  unique(moves, 'personal.moves')

  const goals = list(p.goals, 'personal.goals').map((g, i) =>
    goal(g, `personal.goals[${i}]`, known),
  )
  unique(goals, 'personal.goals')

  return {
    owner: text(p.owner, 'personal.owner'),
    main,
    accounts,
    moves,
    routes: entries(p.routes, 'personal.routes', (id, where) => current(text(id, where), where)),
    goals,
    done: byMonth(p.done, 'personal.done', (marks, where) => entries(marks, where, done)),
  }
}

function account(input: unknown, where: string): PersonalAccount {
  const a = record(input, where, ['id', 'name', 'kind'])
  return {
    id: text(a.id, `${where}.id`),
    name: text(a.name, `${where}.name`),
    kind: oneOf(a.kind, KINDS, `${where}.kind`),
  }
}

function move(input: unknown, where: string): Move {
  if (!isObject(input)) fail(where, 'objet attendu')
  const { day: dayOfMonth, ...rest } = input
  const m = record(rest, where, ['id', 'label', 'amount', 'frequency', 'from', 'to'])
  const frequency = oneOf(m.frequency, FREQUENCIES, `${where}.frequency`)
  if (dayOfMonth !== undefined) {
    if (frequency !== 'monthly') fail(`${where}.day`, 'réservé aux mouvements mensuels')
    if (cents(dayOfMonth, `${where}.day`, 1) > 31) fail(`${where}.day`, 'jour du mois attendu')
  }
  const end = (value: unknown, key: string) =>
    value === null ? null : text(value, `${where}.${key}`)
  return {
    id: text(m.id, `${where}.id`),
    label: text(m.label, `${where}.label`),
    amount: cents(m.amount, `${where}.amount`, 1),
    frequency,
    from: end(m.from, 'from'),
    to: end(m.to, 'to'),
    ...(dayOfMonth !== undefined && { day: dayOfMonth as number }),
  }
}

function goal(input: unknown, where: string, known: (id: string, where: string) => string): Goal {
  if (!isObject(input)) fail(where, 'objet attendu')
  const { actual, ...rest } = input
  const g = record(rest, where, ['id', 'name', 'monthly', 'from', 'to', 'accounts'])
  const from = month(g.from, `${where}.from`)
  const to = month(g.to, `${where}.to`)
  if (to < from) fail(where, 'période à l’envers')
  return {
    id: text(g.id, `${where}.id`),
    name: text(g.name, `${where}.name`),
    monthly: cents(g.monthly, `${where}.monthly`, 1),
    from,
    to,
    accounts: list(g.accounts, `${where}.accounts`).map((id, i) =>
      known(text(id, `${where}.accounts[${i}]`), `${where}.accounts[${i}]`),
    ),
    ...(actual !== undefined && {
      actual: byMonth(actual, `${where}.actual`, (amount, at) => cents(amount, at, 0)),
    }),
  }
}

function done(input: unknown, where: string): Done {
  const mark = record(input, where, ['day', 'amount'])
  return { day: day(mark.day, `${where}.day`), amount: cents(mark.amount, `${where}.amount`, 1) }
}

function month(input: unknown, where: string): string {
  if (typeof input !== 'string' || !MONTH_KEY.test(input)) fail(where, 'mois attendu, AAAA-MM')
  return input
}

function entries<T>(input: unknown, where: string, read: (value: unknown, where: string) => T) {
  if (!isObject(input)) fail(where, 'objet attendu')
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      text(key, where),
      read(value, `${where}[${key}]`),
    ]),
  )
}

/** Comme `entries`, avec des clés « AAAA-MM ». */
function byMonth<T>(input: unknown, where: string, read: (value: unknown, where: string) => T) {
  const all = entries(input, where, read)
  for (const key of Object.keys(all)) month(key, where)
  return all
}

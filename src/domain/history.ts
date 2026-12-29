import type { AppData, Done, History, Snapshot } from './data'
import { addMonths, chargesIn, settleCharges } from './schedule'
import { computeSplit } from './split'
import type { Charge } from './types'

/** Les clés de l'historique : « AAAA-MM », de 2000 à 2999 (garde-fou contre un fichier absurde). */
export const MONTH_KEY = /^2\d{3}-(0[1-9]|1[0-2])$/

/** Le mois à l'horloge locale de l'appareil ; `now` sert aux tests. */
export const monthOf = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

/** Les mois de l'historique, du plus ancien au plus récent. */
export const sortedMonths = (history: History): string[] => Object.keys(history).sort()

/** L'état d'un mois, sans l'historique ni le drapeau « reconduit ». */
export const snapshotOf = ({ household, charges, categories }: AppData): Snapshot => ({
  household,
  charges,
  categories,
})

/**
 * Comble les mois sans ouverture de l'app, jusqu'à `month` inclus, avec le dernier instantané
 * marqué « reconduit ». Un changement prévu s'applique au mois dit, dans les données aussi.
 * Sans historique, le mois reçoit les données actuelles. Ne réécrit rien.
 */
export function carryForward(data: AppData, month: string): AppData {
  const [last, latest] =
    Object.entries(data.history)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .at(-1) ?? []
  if (!last || !latest) return { ...data, history: { [month]: snapshotOf(data) } }
  if (last >= month) return data
  const history = { ...data.history }
  const { household, charges, categories } = latest
  for (let m = addMonths(last, 1); m <= month; m = addMonths(m, 1)) {
    history[m] = { household, charges: settleCharges(charges, m), categories, carried: true }
  }
  return { ...data, charges: settleCharges(data.charges, month), history }
}

/**
 * À chaque sauvegarde : le mois courant prend l'instantané des données (donc perd « reconduit »).
 * Les mois passés ne sont jamais réécrits ; ceux qui manquent sont reconduits d'abord.
 * Les virements déjà marqués comme faits le restent.
 */
export function recordMonth(data: AppData, month: string): AppData {
  const filled = carryForward(data, month)
  const done = filled.history[month]?.done
  const snapshot = { ...snapshotOf(filled), ...(done && { done }) }
  return { ...filled, history: { ...filled.history, [month]: snapshot } }
}

/** Marque le virement d'un membre comme fait, ou retire la marque (null). */
export function markDone(
  data: AppData,
  month: string,
  memberId: string,
  mark: Done | null,
): AppData {
  const { done: before = {}, ...snapshot } = data.history[month] ?? snapshotOf(data)
  const done = Object.fromEntries(Object.entries(before).filter(([id]) => id !== memberId))
  if (mark) done[memberId] = mark
  const marked = Object.keys(done).length > 0 ? { ...snapshot, done } : snapshot
  return { ...data, history: { ...data.history, [month]: marked } }
}

/**
 * Le contenu d'un mois avec les seules charges qui y comptent, aux conditions de ce mois.
 * Mois gardé : son instantané. Mois à venir : une projection des données actuelles.
 */
export function monthContent(data: AppData, month: string): Snapshot {
  const snapshot = data.history[month] ?? snapshotOf(data)
  return { ...snapshot, charges: chargesIn(snapshot.charges, month) }
}

/** Les champs d'une charge qui comptent pour une comparaison, dans l'ordre d'affichage. */
const CHARGE_FIELDS = ['label', 'amount', 'frequency', 'paidFrom', 'categoryId'] as const
export type ChargeField = (typeof CHARGE_FIELDS)[number]

export interface MonthDiff {
  /** T du mois − T du mois précédent, en centimes. */
  totalDelta: number
  added: Charge[]
  removed: Charge[]
  changed: { before: Charge; after: Charge; fields: ChargeField[] }[]
}

/** Ce qui change entre deux mois ; chaque T se calcule avec le foyer de son instantané. */
export function compareMonths(previous: Snapshot, month: Snapshot): MonthDiff {
  const before = new Map(previous.charges.map((c) => [c.id, c]))
  const after = new Map(month.charges.map((c) => [c.id, c]))
  return {
    totalDelta:
      computeSplit(month.household, month.charges).total -
      computeSplit(previous.household, previous.charges).total,
    added: month.charges.filter((c) => !before.has(c.id)),
    removed: previous.charges.filter((c) => !after.has(c.id)),
    changed: month.charges.flatMap((c) => {
      const old = before.get(c.id)
      const fields = old ? CHARGE_FIELDS.filter((f) => old[f] !== c[f]) : []
      return old && fields.length > 0 ? [{ before: old, after: c, fields }] : []
    }),
  }
}

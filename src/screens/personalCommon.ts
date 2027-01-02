import { planOf, type Personal, type PersonalAccount, type Plan } from '../domain/personal'
import { useStore } from '../storage/store'

/** « Mes comptes », leur plan du mois et de quoi les modifier. Seulement sous AccountsGate. */
export function usePersonal() {
  const { data, charges, split, month, personal, updatePersonal } = useStore()
  const plan = personal && planOf(personal, data.household, charges, split, month)
  if (!personal || !plan) throw new Error('usePersonal hors de AccountsGate')
  const account = (id: string): PersonalAccount => {
    const found = personal.accounts.find((a) => a.id === id)
    if (!found) throw new RangeError(`compte inconnu ${id}`)
    return found
  }
  /** Le plan tel qu'il serait après un changement, pour en montrer l'effet avant d'enregistrer. */
  const planWith = (next: Personal): Plan =>
    planOf(next, data.household, charges, split, month) ?? plan
  const change = (edit: (personal: Personal) => Personal) => updatePersonal((p) => p && edit(p))
  return { personal, plan, planWith, account, change, main: account(personal.main) }
}

/** Ajoute l'élément, ou remplace celui qui porte son id. */
export const upsert = <T extends { id: string }>(items: readonly T[], item: T): T[] =>
  items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item]

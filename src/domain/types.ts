// Tous les montants sont en centimes entiers.

export type Frequency = 'monthly' | 'quarterly' | 'yearly'

export const MIN_MEMBERS = 2
export const MAX_MEMBERS = 6

/** « joint » ou « m:<id du membre> » : le compte perso d'un membre. */
export type AccountRef = 'joint' | `m:${string}`

export const memberAccount = (memberId: string): AccountRef => `m:${memberId}`

export interface Member {
  /** Stable : les charges y font référence. */
  id: string
  name: string
  /** Revenu net mensuel ; null tant qu'il n'est pas renseigné. */
  income: number | null
}

export interface Household {
  /** De MIN_MEMBERS à MAX_MEMBERS. */
  members: readonly Member[]
}

export interface Category {
  id: string
  name: string
}

/** Un jour, « AAAA-MM-JJ » : se compare et se trie comme du texte. */
export type Day = string

/** Ce qui pèse sur les virements, et peut changer à partir d'un mois donné. */
export interface ChargeTerms {
  amount: number
  frequency: Frequency
  paidFrom: AccountRef
  /** Un prélèvement connu, dont les autres se déduisent ; absent = « sans date ». */
  due?: Day
}

/** Un changement prévu : ces conditions remplacent celles de la charge dès le mois `from`. */
export interface PlannedTerms extends ChargeTerms {
  /** « AAAA-MM » */
  from: string
}

export interface Charge extends ChargeTerms {
  id: string
  label: string
  /** null = « Sans catégorie ». */
  categoryId: string | null
  planned?: PlannedTerms
}

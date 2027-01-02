import { describe, expect, it } from 'vitest'
import {
  goalProgress,
  markTransfer,
  monthsBetween,
  planOf,
  removeAccount,
  transferKey,
  type Goal,
  type Move,
  type Personal,
} from './personal'
import { computeSplit } from './split'
import type { AccountRef, Charge, Frequency, Household } from './types'

const MONTH = '2027-01'
const household: Household = {
  members: [
    { id: 'lui', name: 'Lui', income: 230000 },
    { id: 'elle', name: 'Elle', income: 194800 },
  ],
}
const charge = (
  id: string,
  amount: number,
  paidFrom: AccountRef,
  day = 5,
  frequency: Frequency = 'monthly',
): Charge => ({
  id,
  label: id,
  amount,
  frequency,
  paidFrom,
  categoryId: null,
  due: `2026-12-${String(day).padStart(2, '0')}`,
})
// Le jeu de référence de REFONTE-V1.md
const charges: Charge[] = [
  charge('loyer', 143129, 'joint', 5),
  charge('elec', 4500, 'm:lui', 12),
  charge('gaz', 2800, 'm:lui', 12),
  charge('freebox', 3499, 'm:lui', 8),
  charge('netflix', 799, 'm:lui', 10),
  charge('auto', 8100, 'm:elle', 3),
]
const move = (id: string, amount: number, from: string | null, to: string | null): Move => ({
  id,
  label: id,
  amount,
  frequency: 'monthly',
  from,
  to,
})
const goal: Goal = {
  id: 'g',
  name: 'Sécurité',
  monthly: 80000,
  from: '2027-01',
  to: '2027-12',
  accounts: ['livret'],
}
const personal = (patch: Partial<Personal> = {}): Personal => ({
  owner: 'lui',
  main: 'bourso',
  accounts: [
    { id: 'bourso', name: 'Boursobank', kind: 'current' },
    { id: 'tr', name: 'Trade Republic', kind: 'current' },
    { id: 'livret', name: 'Livret', kind: 'savings' },
    { id: 'pea', name: 'PEA', kind: 'investment' },
  ],
  moves: [
    move('impôts', 4000, 'bourso', null),
    move('mobile', 1299, 'tr', null),
    { ...move('plan', 10000, 'tr', 'pea'), day: 2 },
    move('épargne', 80000, 'bourso', 'livret'),
  ],
  routes: { freebox: 'tr', netflix: 'tr' },
  goals: [goal],
  done: {},
  ...patch,
})
const plan = (p = personal(), list = charges, h = household) =>
  planOf(p, h, list, computeSplit(h, list), MONTH)!

describe('planOf', () => {
  it('le virement au foyer est celui du calcul partagé, charges avancées déduites', () => {
    const { household: h, due, paid } = plan()
    expect({ due, paid }).toEqual({ due: 88160, paid: 11598 })
    expect(h).toEqual({ amount: 76562, toJoint: 76562, direct: [], day: 5 })
  })

  it('un compte secondaire reçoit exactement ce qui en part, charges du foyer comprises', () => {
    expect(plan().transfers[0]).toEqual({
      from: 'bourso',
      to: 'tr',
      amount: 3499 + 799 + 1299 + 10000,
      auto: 3499 + 799 + 1299 + 10000,
      day: 2,
      labels: ['freebox', 'netflix', 'mobile', 'plan'],
    })
    expect(plan().left['tr']).toBe(0)
  })

  it('épargne et placement ne sont pas des dépenses ; le reste fait le compte', () => {
    const p = plan()
    expect(p).toMatchObject({ spending: 5299, savings: 80000, investments: 10000 })
    expect(p.rest).toBe(230000 - 88160 - 5299 - 80000 - 10000)
    expect(p.left['bourso']).toBe(p.rest)
  })

  it('ce qui part du principal fait bien la différence', () => {
    const p = plan()
    const out = p.transfers.filter((t) => t.from === 'bourso').reduce((n, t) => n + t.amount, 0)
    // Électricité et gaz, impôts, virement au foyer, virements vers ses comptes
    expect(230000 - 4500 - 2800 - 4000 - p.household.amount - out).toBe(p.left['bourso'])
  })

  it('un seul virement par couple de comptes : la part calculée et la part décidée s’ajoutent', () => {
    const p = personal()
    const { transfers } = plan({ ...p, moves: [...p.moves, move('argent', 2000, 'bourso', 'tr')] })
    const toTr = transfers.filter((t) => t.to === 'tr')
    expect(toTr).toHaveLength(1)
    // L'argent décidé couvre une partie du besoin : le total ne change pas
    expect(toTr[0]).toMatchObject({ amount: 15597, auto: 13597 })
  })

  it('un compte secondaire avec son propre revenu garde le surplus', () => {
    const p = personal()
    const r = plan({ ...p, moves: [...p.moves, move('loyers', 50000, null, 'tr')] })
    expect(r.transfers.some((t) => t.to === 'tr')).toBe(false)
    expect(r.left['tr']).toBe(50000 - 15597)
    expect(r.left['bourso']! + r.left['tr']!).toBe(r.rest)
  })

  it('qui avance plus que sa part ne vire rien au foyer et reçoit la différence', () => {
    const list = charges.map((c) => (c.id === 'loyer' ? { ...c, paidFrom: 'm:lui' as const } : c))
    const p = plan(personal(), list)
    expect(p.household.amount).toBe(0)
    expect(p.received).toBe(66567)
    expect(p.rest).toBe(plan().rest)
  })

  it('une route vers un compte disparu revient au principal', () => {
    const p = personal({ routes: { freebox: 'parti', netflix: 'livret' } })
    expect(plan(p).transfers[0]?.labels).toEqual(['mobile', 'plan'])
  })

  it('sans revenu renseigné, le plan le dit', () => {
    const h = { members: [{ ...household.members[0]!, income: null }, household.members[1]!] }
    expect(plan(personal(), charges, h).incomeMissing).toBe(true)
  })

  it('null quand le propriétaire a quitté le foyer', () => {
    const gone = personal({ owner: 'parti' })
    expect(planOf(gone, household, charges, computeSplit(household, charges), MONTH)).toBeNull()
  })

  it('les restes font toujours le reste total (foyers et mouvements aléatoires)', () => {
    let seed = 42
    const random = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n
    const ids = ['bourso', 'tr', 'livret', 'pea']
    const frequencies: Frequency[] = ['monthly', 'quarterly', 'yearly']
    const payers: AccountRef[] = ['joint', 'm:lui', 'm:elle']
    for (let run = 0; run < 2000; run++) {
      const list = Array.from({ length: random(6) }, (_, i) =>
        charge(
          `c${i}`,
          1 + random(200000),
          payers[random(3)]!,
          1 + random(28),
          frequencies[random(3)],
        ),
      )
      const moves = Array.from({ length: random(8) }, (_, i): Move => {
        const from = random(5) === 0 ? null : ids[random(2)]!
        const to = from === null ? ids[random(2)]! : random(2) ? null : ids[random(4)]!
        return {
          ...move(`m${i}`, 1 + random(90000), from, to === from ? null : to),
          frequency: frequencies[random(3)]!,
        }
      })
      const routes = Object.fromEntries(list.map((c) => [c.id, ids[random(2)]!]))
      const p = plan(personal({ moves, routes }), list)
      expect(Object.values(p.left).reduce((n, v) => n + v, 0)).toBe(p.rest)
      expect(p.left['tr']).toBeGreaterThanOrEqual(0)
      expect(p.household.amount + p.paid - p.received).toBe(p.due)
    }
  })
})

describe('markTransfer', () => {
  it('marque puis retire, sans laisser de mois vide', () => {
    const key = transferKey('bourso', 'livret')
    const marked = markTransfer(personal(), MONTH, key, { day: '2027-01-02', amount: 80000 })
    expect(marked.done).toEqual({ [MONTH]: { [key]: { day: '2027-01-02', amount: 80000 } } })
    expect(markTransfer(marked, MONTH, key, null).done).toEqual({})
  })
})

describe('goalProgress', () => {
  const key = transferKey('bourso', 'livret')
  const saved = (month: string, amount = 80000) => ({
    [month]: { [key]: { day: `${month}-02`, amount } },
  })

  it('800 € par mois sur un an font 9 600 €', () => {
    const p = goalProgress(personal(), goal, MONTH)
    expect(p).toMatchObject({ saved: 0, target: 960000, open: 12, pace: 80000, projected: 960000 })
  })

  it('un virement marqué compte, le mois n’est plus à faire', () => {
    const p = goalProgress(personal({ done: saved('2027-01') }), goal, MONTH)
    expect(p).toMatchObject({ saved: 80000, open: 11, pace: 80000, projected: 960000 })
  })

  it('un mois manqué se rattrape sur les suivants', () => {
    const p = goalProgress(personal({ done: saved('2027-01') }), goal, '2027-03')
    expect(p).toMatchObject({ open: 10, pace: 88000, projected: 880000 })
    expect(p.months[1]).toEqual({ month: '2027-02', saved: null })
  })

  it('une correction à la main remplace les virements du mois', () => {
    const fixed = { ...goal, actual: { '2027-01': 50000 } }
    expect(goalProgress(personal({ done: saved('2027-01') }), fixed, MONTH).saved).toBe(50000)
  })

  it('seuls les comptes cochés comptent', () => {
    const done = { [MONTH]: { 'tr>pea': { day: '2027-01-16', amount: 10000 } } }
    expect(goalProgress(personal({ done }), goal, MONTH).saved).toBe(0)
    const both = { ...goal, accounts: ['livret', 'pea'] }
    expect(goalProgress(personal({ done }), both, MONTH)).toMatchObject({
      saved: 10000,
      planned: 90000,
    })
  })

  it('période finie : plus rien à rattraper', () => {
    expect(goalProgress(personal(), goal, '2028-02')).toMatchObject({ open: 0, pace: 0 })
  })

  it('une période à l’envers est vide', () => {
    expect(monthsBetween('2027-03', '2027-01')).toEqual([])
  })
})

describe('removeAccount', () => {
  it('retire le compte, ses mouvements, ses routes et ses objectifs liés', () => {
    const p = removeAccount(personal(), 'tr')
    expect(p.moves.map((m) => m.id)).toEqual(['impôts', 'épargne'])
    expect(p.routes).toEqual({})
    expect(removeAccount(personal(), 'livret').goals[0]?.accounts).toEqual([])
  })

  it('refuse le compte principal', () => {
    expect(() => removeAccount(personal(), 'bourso')).toThrow(RangeError)
  })
})

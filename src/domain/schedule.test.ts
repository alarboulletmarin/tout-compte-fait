import { describe, expect, it } from 'vitest'
import { initialData, type AppData } from './data'
import { recordMonth } from './history'
import {
  addMonths,
  anchorDayOfMonth,
  anchorDue,
  anchorPast,
  changeTerms,
  chargesIn,
  dayOf,
  deadline,
  fallsIn,
  firstShortfall,
  isDay,
  nextOccurrence,
  occurrenceIn,
  reserveIn,
  startsAfter,
  totalOf,
  withDue,
} from './schedule'
import { computeSplit } from './split'
import type { Charge, Frequency } from './types'

const charge = (id: string, amount: number, extra: Partial<Charge> = {}): Charge => ({
  id,
  label: id,
  amount,
  frequency: 'monthly',
  paidFrom: 'joint',
  categoryId: null,
  ...extra,
})

// Le jeu de référence de CLAUDE.md, daté, plus une charge annuelle et une trimestrielle
const HOME: Charge[] = [
  charge('Loyer', 143129, { due: '2026-12-05' }),
  charge('Électricité', 4500, { paidFrom: 'm:lui', due: '2026-12-08' }),
  charge('Gaz', 2800, { paidFrom: 'm:lui', due: '2026-12-08' }),
  charge('Freebox', 3499, { paidFrom: 'm:lui', due: '2026-12-02' }),
  charge('Netflix', 799, { paidFrom: 'm:lui', due: '2026-12-21' }),
  charge('Assurance auto', 8100, { paidFrom: 'm:elle', due: '2026-12-10' }),
  charge('Assurance habitation', 24000, { frequency: 'yearly', due: '2026-03-02' }),
  charge('Eau', 9600, { frequency: 'quarterly', due: '2026-11-20' }),
]
const household = {
  members: [
    { id: 'lui', name: 'Lui', income: 230000 },
    { id: 'elle', name: 'Elle', income: 194800 },
  ],
}
const dataFrom = (charges: Charge[], month: string): AppData =>
  recordMonth({ ...initialData({} as never), household, charges, categories: [] }, month)

describe('jours et mois', () => {
  it('lit le jour à l’horloge locale', () => {
    expect(dayOf(new Date(2027, 0, 4, 23, 59))).toBe('2027-01-04')
  })
  it('ajoute et retire des mois, changement d’année compris', () => {
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-11', 14)).toBe('2028-01')
    expect(addMonths('2027-12', 0)).toBe('2027-12')
  })
  it.each([
    ['2027-02-28', true],
    ['2028-02-29', true],
    ['2027-02-29', false],
    ['2027-04-31', false],
    ['2027-04-00', false],
    ['1999-04-01', false],
    ['2027-4-1', false],
    ['', false],
  ])('isDay(%s) → %s', (text, ok) => expect(isDay(text)).toBe(ok))
})

describe('occurrenceIn', () => {
  it('le 31 tombe le dernier jour des mois courts, puis revient au 31', () => {
    const c = charge('c', 1, { due: '2027-01-31' })
    expect(['2027-02', '2027-03', '2027-04', '2028-02'].map((m) => occurrenceIn(c, m))).toEqual([
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
      '2028-02-29',
    ])
  })
  it('trimestrielle et annuelle : seulement leurs mois', () => {
    const q = charge('q', 1, { frequency: 'quarterly', due: '2026-11-20' })
    const falls = Array.from({ length: 12 }, (_, i) => addMonths('2027-01', i)).filter((m) =>
      occurrenceIn(q, m),
    )
    expect(falls).toEqual(['2027-02', '2027-05', '2027-08', '2027-11'])
    const y = charge('y', 1, { frequency: 'yearly', due: '2026-03-02' })
    expect(occurrenceIn(y, '2027-03')).toBe('2027-03-02')
    expect(occurrenceIn(y, '2027-04')).toBeNull()
  })
  it('rien avant la première date, ni sans date', () => {
    expect(occurrenceIn(charge('c', 1, { due: '2027-03-05' }), '2027-02')).toBeNull()
    expect(occurrenceIn(charge('c', 1), '2027-02')).toBeNull()
  })
})

describe('saisie d’un prochain prélèvement', () => {
  const today = '2027-01-04'

  it.each<[string, Frequency]>([
    ['2027-01-05', 'monthly'],
    ['2027-02-03', 'monthly'],
    ['2027-03-20', 'quarterly'],
    ['2027-10-14', 'yearly'],
    ['2027-01-04', 'monthly'],
    ['2028-02-29', 'yearly'],
    ['2027-01-31', 'monthly'],
  ])('%s, %s : la date rouverte est la date saisie', (next, frequency) => {
    const c = charge('c', 1200, { frequency, due: anchorDue(next, frequency, today) })
    expect(nextOccurrence(c, today)).toBe(next)
  })

  it('à moins d’une période, la charge compte tout de suite', () => {
    const c = charge('c', 1, { frequency: 'yearly', due: anchorDue('2027-10-14', 'yearly', today) })
    expect(startsAfter(c, '2027-01')).toBeNull()
  })

  it('au-delà, elle attend le premier mois où mettre de côté', () => {
    const monthly = charge('c', 1, { due: anchorDue('2027-04-10', 'monthly', today) })
    expect(startsAfter(monthly, '2027-01')).toBe('2027-04')
    expect(chargesIn([monthly], '2027-03')).toEqual([])
    expect(chargesIn([monthly], '2027-04')).toEqual([monthly])
    const due = anchorDue('2028-01-20', 'yearly', today)
    expect(startsAfter(charge('y', 1, { frequency: 'yearly', due }), '2027-01')).toBe('2027-02')
  })

  it('dater une charge qui court déjà ne la suspend jamais', () => {
    const due = anchorPast('2027-04-20', 'quarterly', today)
    expect(due).toBe('2026-10-20')
    expect(startsAfter(charge('q', 1, { frequency: 'quarterly', due }), '2027-01')).toBeNull()
  })

  it('anchorDayOfMonth garde le 31', () => {
    expect(anchorDayOfMonth(31, '2027-03-04')).toBe('2027-01-31')
    expect(anchorDayOfMonth(4, today)).toBe('2027-01-04')
  })

  it('firstShortfall : 120 € par an ajoutés en janvier pour octobre', () => {
    const c = charge('c', 12000, { frequency: 'yearly' })
    expect(firstShortfall(c, '2027-10-14', '2027-01')).toBe(2000)
    expect(firstShortfall(c, '2027-12-14', '2027-01')).toBe(0)
    expect(firstShortfall(c, '2028-06-14', '2027-01')).toBe(0)
    expect(firstShortfall(charge('m', 500), '2027-01-14', '2027-01')).toBe(0)
  })
})

describe('changeTerms et withDue', () => {
  const c = charge('c', 799, { due: '2026-12-21' })
  const terms = { amount: 999, frequency: 'monthly', paidFrom: 'joint', due: '2026-12-21' } as const

  it('plus tard : rien ne bouge avant le mois dit', () => {
    const next = changeTerms(c, terms, '2027-02')
    expect(chargesIn([next], '2027-01')).toEqual([c])
    expect(chargesIn([next], '2027-02')).toEqual([{ ...c, amount: 999 }])
  })
  it('tout de suite : le changement déjà prévu reste prévu', () => {
    const later = changeTerms(c, terms, '2027-02')
    const now = changeTerms(later, { ...terms, amount: 899 }, null)
    expect(chargesIn([now], '2027-01')[0]!.amount).toBe(899)
    expect(chargesIn([now], '2027-02')[0]!.amount).toBe(999)
  })
  it('une nouvelle date suit dans le changement prévu ; retirée, la clé disparaît', () => {
    const later = changeTerms(c, terms, '2027-02')
    expect(withDue(later, '2027-01-02')).toMatchObject({
      due: '2027-01-02',
      planned: { due: '2027-01-02' },
    })
    expect(withDue(later, undefined)).not.toHaveProperty('due')
    expect(withDue(later, undefined).planned).not.toHaveProperty('due')
  })
})

describe('fallsIn', () => {
  it('trie par jour et donne le premier prélèvement du joint', () => {
    const january = fallsIn(HOME, '2027-01')
    expect(january.map((f) => f.charge.id)).toEqual([
      'Freebox',
      'Loyer',
      'Électricité',
      'Gaz',
      'Assurance auto',
      'Netflix',
    ])
    expect(deadline(january)).toBe('2027-01-05')
    expect(totalOf(january)).toBe(162827)
    // En mars, l'assurance habitation tombe le 2, avant le loyer
    expect(deadline(fallsIn(HOME, '2027-03'))).toBe('2027-03-02')
  })
  it('les mensuelles sans date viennent à la fin, les autres sans date n’y sont pas', () => {
    const falls = fallsIn(
      [
        charge('a', 1),
        charge('q', 1, { frequency: 'quarterly' }),
        charge('b', 1, { due: '2027-01-05' }),
      ],
      '2027-01',
    )
    expect(falls.map((f) => [f.charge.id, f.day])).toEqual([
      ['b', '2027-01-05'],
      ['a', null],
    ])
    expect(deadline(falls.slice(1))).toBeNull()
  })
  it('sur un an, ce qui tombe fait douze fois le total mensuel', () => {
    const year = Array.from({ length: 12 }, (_, i) =>
      totalOf(fallsIn(HOME, addMonths('2027-01', i))),
    )
    expect(year[1]).toBe(172427)
    expect(year[2]).toBe(186827)
    expect(year.reduce((a, b) => a + b)).toBe(computeSplit(household, HOME).total * 12)
  })
})

describe('reserveIn', () => {
  it('un mois sans grosse charge : ce que les virements mettent de côté', () => {
    const data = dataFrom(HOME, '2027-01')
    const reserve = reserveIn(data, chargesIn(HOME, '2027-01'), '2027-01')
    expect(reserve.falling).toEqual([])
    expect(reserve.waitingAmount).toBe(5200)
    expect(reserve.waiting.map((w) => [w.charge.id, w.next])).toEqual([
      ['Assurance habitation', '2027-03-02'],
      ['Eau', '2027-02-20'],
    ])
  })
  it('compte les mois connus : tout est prêt, ou il manque', () => {
    const data = dataFrom(HOME, '2027-01')
    const may = reserveIn(data, HOME, '2027-05').falling
    expect(may).toMatchObject([{ saved: 9600, since: '2027-03' }])
    const march = reserveIn(data, HOME, '2027-03').falling
    expect(march).toMatchObject([{ saved: 6000, since: '2027-01' }])
  })
  it('les comptes personnels n’y sont pas', () => {
    const own = [charge('Auto', 60000, { frequency: 'yearly', paidFrom: 'm:elle' })]
    expect(reserveIn(dataFrom(own, '2027-01'), own, '2027-01').waiting).toEqual([])
  })
})

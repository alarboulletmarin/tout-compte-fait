import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Personal } from '../domain/personal'
import { clearAll, importFromText, loadData, loadPersonal, saveData, savePersonal } from './db'
import { sample } from './fixtures'
import { validatePersonal } from './personalSchema'
import { InvalidDataError } from './schema'
import { encodeFrames, Receiver } from './sync'
import { parseExport, serializeExport } from './transfer'

const NOW = new Date('2027-01-02T12:00:00Z')
const personal = (): Personal => ({
  owner: 'lui',
  main: 'bourso',
  accounts: [
    { id: 'bourso', name: 'Boursobank', kind: 'current' },
    { id: 'tr', name: 'Trade Republic', kind: 'current' },
    { id: 'pea', name: 'PEA', kind: 'investment' },
  ],
  moves: [
    { id: 'm', label: 'Plan', amount: 10000, frequency: 'monthly', from: 'tr', to: 'pea', day: 16 },
  ],
  routes: { a: 'tr' },
  goals: [
    {
      id: 'g',
      name: 'PEA 2027',
      monthly: 10000,
      from: '2027-01',
      to: '2027-12',
      accounts: ['pea'],
      actual: { '2027-01': 0 },
    },
  ],
  done: { '2027-01': { 'tr>pea': { day: '2027-01-16', amount: 10000 } } },
})

beforeEach(clearAll)

describe('« Mes comptes » sur l’appareil', () => {
  it('sont relus tels qu’enregistrés, à part du foyer', async () => {
    await saveData(sample())
    await savePersonal(personal())
    expect(await loadPersonal()).toEqual(personal())
    expect(await loadData()).toEqual(sample())
  })

  it('null efface ; « tout effacer » aussi', async () => {
    await savePersonal(personal())
    await savePersonal(null)
    expect(await loadPersonal()).toBeNull()
    await savePersonal(personal())
    await clearAll()
    expect(await loadPersonal()).toBeNull()
  })

  it('signalent un enregistrement illisible', async () => {
    const db = await openDB('tout-compte-fait')
    await db.put('app', { schemaVersion: 99, data: {} }, 'personal')
    db.close()
    await expect(loadPersonal()).rejects.toThrow(InvalidDataError)
  })
})

describe('export et import', () => {
  it('un export du foyer ne contient rien des comptes personnels', async () => {
    const text = serializeExport(sample(), NOW)
    for (const word of ['personal', 'Trade Republic', 'PEA']) expect(text).not.toContain(word)
    const frames = await encodeFrames(sample(), NOW)
    const receiver = new Receiver()
    let last
    for (const frame of frames) last = await receiver.accept(frame)
    expect(last).toMatchObject({ kind: 'done' })
    expect(last?.kind === 'done' && last.file.personal).toBeUndefined()
  })

  it('joints, ils reviennent à l’identique, par fichier et par code QR', async () => {
    const result = parseExport(serializeExport(sample(), NOW, personal()))
    expect(result.ok && result.file.personal).toEqual(personal())
    const receiver = new Receiver()
    let last
    for (const f of await encodeFrames(sample(), NOW, personal())) last = await receiver.accept(f)
    expect(last?.kind === 'done' && last.file.personal).toEqual(personal())
  })

  it('importer un fichier du foyer garde ceux de l’appareil', async () => {
    await savePersonal(personal())
    await importFromText(serializeExport(sample(), NOW))
    expect(await loadPersonal()).toEqual(personal())
  })

  it('des comptes personnels invalides rejettent tout le fichier', async () => {
    await saveData(sample())
    const text = serializeExport(sample(), NOW, personal()).replace('"investment"', '"crypto"')
    expect((await importFromText(text)).ok).toBe(false)
    expect(await loadPersonal()).toBeNull()
  })
})

describe('validatePersonal', () => {
  const cases: [string, (p: Personal) => void][] = [
    ['un principal qui n’est pas courant', (p) => (p.main = 'pea')],
    ['un départ depuis un placement', (p) => (p.moves[0]!.from = 'pea')],
    ['un compte inconnu', (p) => (p.moves[0]!.to = 'parti')],
    ['un mouvement sans compte', (p) => Object.assign(p.moves[0]!, { from: null, to: null })],
    ['un revenu versé sur un placement', (p) => (p.moves[0]!.from = null)],
    ['un jour hors du mois', (p) => (p.moves[0]!.day = 32)],
    ['un jour sur un mouvement annuel', (p) => (p.moves[0]!.frequency = 'yearly')],
    ['une route vers un placement', (p) => (p.routes['a'] = 'pea')],
    ['une période à l’envers', (p) => (p.goals[0]!.to = '2026-01')],
    ['un mois mal écrit', (p) => (p.done = { janvier: {} })],
    ['un montant à virgule', (p) => (p.moves[0]!.amount = 1.5)],
    ['une clé en trop', (p) => Object.assign(p, { extra: 1 })],
  ]
  it.each(cases)('refuse %s', (_, change) => {
    const bad = personal()
    change(bad)
    expect(() => validatePersonal(bad)).toThrow(InvalidDataError)
  })

  it('accepte une charge supprimée et un propriétaire retiré du foyer', () => {
    const p = { ...personal(), owner: 'parti', routes: { supprimée: 'tr' } }
    expect(validatePersonal(p)).toEqual(p)
  })
})

import type { AppData } from '../domain/data'
import type { Personal } from '../domain/personal'
import { readPersonal, storePersonal } from './personalSchema'
import { InvalidDataError, isObject, migrate, record, SCHEMA_VERSION, validateData } from './schema'

export const APP_ID = 'tout-compte-fait'

export interface ExportFile {
  app: typeof APP_ID
  schemaVersion: number
  exportedAt: string
  data: AppData
  /** « Mes comptes » : seulement si on a choisi de les joindre. */
  personal?: Personal
}

export type ParseResult = { ok: true; file: ExportFile } | { ok: false; reason: string }

/** Ce qui s'écrit dans le fichier ou le code QR. « Mes comptes » n'y est que si on les passe. */
export function buildExport(data: AppData, now = new Date(), personal: Personal | null = null) {
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data,
    ...(personal && { personal: storePersonal(personal) }),
  }
}

export function serializeExport(
  data: AppData,
  now = new Date(),
  personal: Personal | null = null,
): string {
  return JSON.stringify(buildExport(data, now, personal), null, 2)
}

/** toutcomptefait-2026-09-28.json, à la date locale. */
export function exportFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `toutcomptefait-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

/**
 * Lit et valide un fichier exporté, sans rien écrire. Le fichier rendu est
 * migré vers la version courante ; `reason` sert au débogage, pas à l'écran.
 */
export function parseExport(text: string): ParseResult {
  try {
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      throw new InvalidDataError('JSON illisible')
    }
    if (!isObject(json)) throw new InvalidDataError('fichier : objet attendu')
    const { personal, ...shared } = json
    const file = record(shared, 'fichier', ['app', 'schemaVersion', 'exportedAt', 'data'])
    if (file.app !== APP_ID) throw new InvalidDataError(`app inattendue : ${String(file.app)}`)
    if (typeof file.exportedAt !== 'string' || Number.isNaN(Date.parse(file.exportedAt))) {
      throw new InvalidDataError('exportedAt : date invalide')
    }
    const data = validateData(migrate(file.data, file.schemaVersion as number))
    return {
      ok: true,
      file: {
        app: APP_ID,
        schemaVersion: SCHEMA_VERSION,
        exportedAt: file.exportedAt,
        data,
        ...(personal !== undefined && { personal: readPersonal(personal) }),
      },
    }
  } catch (error) {
    if (error instanceof InvalidDataError) return { ok: false, reason: error.message }
    throw error
  }
}

import type { AppData } from '../domain/data'
import type { Personal } from '../domain/personal'
import { exportFileName, serializeExport } from './transfer'

// `personal` : « Mes comptes », ou null pour n'exporter que le foyer
function exportFile(data: AppData, personal: Personal | null): File {
  const text = serializeExport(data, new Date(), personal)
  return new File([text], exportFileName(), { type: 'application/json' })
}

/** Enregistre l'export dans les téléchargements. */
export function downloadExport(data: AppData, personal: Personal | null): void {
  const file = exportFile(data, personal)
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  link.click()
  // Laisse au navigateur le temps de lancer le téléchargement
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * « Envoyer vers… » : feuille de partage du système avec le fichier,
 * ou téléchargement si le navigateur ne sait pas partager de fichier.
 * Renvoie false quand on s'est rabattu sur le téléchargement.
 */
export async function shareExport(data: AppData, personal: Personal | null): Promise<boolean> {
  const file = exportFile(data, personal)
  if (!navigator.canShare?.({ files: [file] })) {
    downloadExport(data, personal)
    return false
  }
  try {
    await navigator.share({ files: [file], title: file.name })
    return true
  } catch (error) {
    // Partage annulé par l'utilisateur : rien à faire. Tout autre échec : téléchargement.
    if (error instanceof DOMException && error.name === 'AbortError') return true
    downloadExport(data, personal)
    return false
  }
}

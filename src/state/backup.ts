// Saving a backup file (used by the settings screen's Backup panel and the backup reminder on STATUS).
import type { GameState } from '../game/types'
import { backupFile } from './storage'
import { exportPhotos } from './photos'

/**
 * Hand the backup to the phone. On iPhone the share sheet opens ("Save to Files");
 * elsewhere it downloads. Returns false if the Player cancelled the share sheet.
 */
export async function saveBackup(state: GameState): Promise<boolean> {
  const file = backupFile(state, await exportPhotos(state.body.photos.map((p) => p.id)))
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'The System backup' })
      return true
    } catch (e) {
      // Cancelled on purpose: don't count it. Any other error: fall back to a download.
      if ((e as Error)?.name === 'AbortError') return false
    }
  }
  downloadFile(file)
  return true
}

/** Download a file the plain way. */
export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

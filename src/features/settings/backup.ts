import { toISODate } from '../../domain/time'
import type { AppState } from '../../domain/types'
import { isAppState } from '../../state/persistence'

/** Bigger than any real board; anything larger is not one of ours. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export const backupFileName = (now: Date) => `camp-backup-${toISODate(now)}.json`

export const serializeBackup = (state: AppState) => JSON.stringify(state, null, 2)

export type BackupResult = { readonly ok: true; readonly state: AppState } | { readonly ok: false; readonly reason: string }

const NOT_OURS = "That file isn't a CAMP backup. Pick a .json file made with Download backup."

/** Never trust a file: parse it defensively and check it has the full shape of the app's data. */
export function parseBackup(text: string): BackupResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, reason: 'That file is too large to be a CAMP backup.' }
  try {
    const parsed: unknown = JSON.parse(text)
    return isAppState(parsed) ? { ok: true, state: parsed } : { ok: false, reason: NOT_OURS }
  } catch {
    return { ok: false, reason: NOT_OURS }
  }
}

export function readFileText(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'))
    reader.readAsText(file)
  })
}

/** Hands the browser a file to save; nothing leaves the device. */
export function downloadText(text: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

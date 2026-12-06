import { allTransitKeys, buildMockDriveLibrary, type Lang, type LibraryEntry, type TextEntry } from '../data/texts'
import { delay, load, save } from './storage'

let library: Record<string, LibraryEntry> | null = null
const lib = () => (library ??= buildMockDriveLibrary())

export function getText(key: string, lang: Lang): TextEntry | null {
  return lib()[key]?.[lang] ?? null
}

export function getLibrary(): LibraryEntry[] {
  return Object.values(lib())
}

export function missingKeys(): string[] {
  const l = lib()
  return allTransitKeys().filter(k => !l[k])
}

export interface SyncInfo { lastSync: number | null; count: number; missing: number }
export const getSyncInfo = (): SyncInfo => load<SyncInfo>('drive-sync', { lastSync: null, count: getLibrary().length, missing: missingKeys().length })

/** Simulates pulling the documents from the Google Drive folder. */
export async function syncFromDrive(): Promise<SyncInfo> {
  await delay(1400)
  library = buildMockDriveLibrary()
  const info = { lastSync: Date.now(), count: getLibrary().length, missing: missingKeys().length }
  save('drive-sync', info)
  return info
}

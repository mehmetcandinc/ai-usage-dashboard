import { del, get, set, update } from 'idb-keyval'
import type { UsageRecord } from '../types/usage'
import { dedupeRecords } from './kpi'

// Gerçek kullanım verisi yalnız bu tarayıcıda (IndexedDB) saklanır; hiçbir sunucuya gitmez.

export type StoredUsage = {
  records: UsageRecord[]
  /** Son aktarımın zamanı (ISO) */
  lastImportAt: string
}

const DATA_KEY = 'claude-code-usage'
const FOLDER_KEY = 'claude-code-folder'
const DAY_MS = 24 * 60 * 60 * 1000

/** Yeni aktarımı eskisine ekler. Eski kayıtlar silinmez: klasörden silinen geçmiş panelde kalır. */
export function mergeImport(
  stored: StoredUsage | undefined,
  incoming: readonly UsageRecord[],
  now: Date,
): StoredUsage {
  return {
    records: dedupeRecords([...(stored?.records ?? []), ...incoming]),
    lastImportAt: now.toISOString(),
  }
}

export function daysSince(iso: string, now: Date): number {
  return Math.floor((now.getTime() - Date.parse(iso)) / DAY_MS)
}

export function loadUsage(): Promise<StoredUsage | undefined> {
  return get<StoredUsage>(DATA_KEY)
}

/** Okuma-birleştirme-yazma tek işlemde (update) yapılır; iki sekme aynı anda aktarsa da kayıp olmaz. */
export async function saveImport(incoming: readonly UsageRecord[], now: Date): Promise<StoredUsage> {
  let result!: StoredUsage
  await update<StoredUsage>(DATA_KEY, (stored) => (result = mergeImport(stored, incoming, now)))
  return result
}

/** "Verimi kaldır": kayıtlar ve hatırlanan klasör silinir. */
export async function clearUsage(): Promise<void> {
  await Promise.all([del(DATA_KEY), del(FOLDER_KEY)])
}

// Seçilen klasörün "tutamacı" (handle): yalnız Chrome/Edge'de saklanabilir.
export const saveFolder = (handle: unknown) => set(FOLDER_KEY, handle)
export const loadFolder = <T>() => get<T>(FOLDER_KEY)

import { loadFolder, saveFolder } from './usageStore'

// Klasörden .jsonl dosyalarını okur. İki yol:
// A) File System Access API (Chrome/Edge): klasör hatırlanır, sonraki aktarım tek tık.
// B) <input webkitdirectory> (tüm tarayıcılar): her seferinde klasör yeniden seçilir.
// Sayfa yalnız kullanıcının seçtiği klasörü görebilir.

// Bu API TypeScript'in standart tiplerinde yok; kullandığımız kadarını tanımlıyoruz.
type PermissionMode = { mode: 'read' }
type DirHandle = {
  kind: 'directory'
  name: string
  values(): AsyncIterable<DirHandle | FileHandle>
  queryPermission(opts: PermissionMode): Promise<PermissionState>
  requestPermission(opts: PermissionMode): Promise<PermissionState>
}
type FileHandle = { kind: 'file'; name: string; getFile(): Promise<File> }
type PickerWindow = { showDirectoryPicker?: (opts: { id: string; mode: 'read' }) => Promise<DirHandle> }

const picker = () => (window as unknown as PickerWindow).showDirectoryPicker

export const supportsFolderPicker = () => typeof picker() === 'function'

async function collectJsonl(dir: DirHandle, out: File[]): Promise<File[]> {
  for await (const entry of dir.values()) {
    if (entry.kind === 'directory') await collectJsonl(entry, out)
    else if (entry.name.endsWith('.jsonl')) out.push(await entry.getFile())
  }
  return out
}

/** Yol A: klasör seçtirir, hatırlar ve dosyaları döndürür. */
export async function pickFolderFiles(): Promise<File[]> {
  const dir = await picker()!({ id: 'claude-projects', mode: 'read' })
  await saveFolder(dir)
  return collectJsonl(dir, [])
}

/**
 * Yol A, tekrar: hatırlanan klasörü okur. Tarayıcı her oturumda izni yeniden sorabilir.
 * Hatırlanan klasör yoksa veya izin verilmezse null döner.
 */
export async function rememberedFolderFiles(): Promise<File[] | null> {
  const dir = await loadFolder<DirHandle>()
  if (!dir) return null
  const opts: PermissionMode = { mode: 'read' }
  if ((await dir.queryPermission(opts)) !== 'granted' && (await dir.requestPermission(opts)) !== 'granted') {
    return null
  }
  return collectJsonl(dir, [])
}

/** Yol B: <input webkitdirectory> ile seçilen dosyalardan .jsonl olanlar. */
export const jsonlFromInput = (files: FileList) => [...files].filter((f) => f.name.endsWith('.jsonl'))

export const readTexts = (files: readonly File[]) => Promise.all(files.map((f) => f.text()))

export async function hasRememberedFolder(): Promise<boolean> {
  return (await loadFolder()) !== undefined
}

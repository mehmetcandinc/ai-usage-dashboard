import { useCallback, useEffect, useState } from 'react'
import { generateMockUsage } from '../data/mockUsage'
import { parseClaudeCodeTexts } from '../lib/claudeCode'
import { importError } from '../lib/importCheck'
import {
  hasRememberedFolder,
  jsonlFromInput,
  pickFolderFiles,
  readTexts,
  rememberedFolderFiles,
} from '../lib/readFolder'
import { clearUsage, loadUsage, saveImport, type StoredUsage } from '../lib/usageStore'
import type { UsageRecord } from '../types/usage'

// Gerçek veri varsa yalnız o, yoksa örnek veri gösterilir (geçiş düğmesi yok; kararlar.md).

const mockRecords = generateMockUsage({ endDate: new Date() })

export type ImportResult = { files: number; added: number; total: number }

export function useUsageData() {
  const [stored, setStored] = useState<StoredUsage | undefined>()
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remembered, setRemembered] = useState(false)
  const [lastResult, setLastResult] = useState<ImportResult | null>(null)

  useEffect(() => {
    Promise.all([loadUsage(), hasRememberedFolder()])
      .then(([data, hasFolder]) => {
        setStored(data)
        setRemembered(hasFolder)
      })
      .catch(() => setError('Kayıtlı veri okunamadı.'))
      .finally(() => setLoading(false))
  }, [])

  const importFiles = useCallback(
    async (getFiles: () => Promise<File[] | null>) => {
      setBusy(true)
      setError(null)
      try {
        const files = await getFiles()
        if (!files) return
        const parsed = files.length === 0 ? [] : parseClaudeCodeTexts(await readTexts(files))
        // Yanlış klasörde boş veri kaydedilmez; yoksa örnek veri kaybolur ve KPI'lar sessizce 0 olur
        const problem = importError(files.length, parsed.length)
        if (problem) {
          setError(problem)
          return
        }
        const before = stored?.records.length ?? 0
        const next = await saveImport(parsed, new Date())
        setStored(next)
        setRemembered(await hasRememberedFolder())
        setLastResult({ files: files.length, added: next.records.length - before, total: next.records.length })
      } catch (e) {
        // Kullanıcı seçim penceresini kapattıysa hata gösterilmez
        if (!(e instanceof DOMException && e.name === 'AbortError')) setError('Aktarım başarısız oldu.')
      } finally {
        setBusy(false)
      }
    },
    [stored],
  )

  // Silme sürerken busy: aktarım düğmeleri kilitlenir; aktarım sürerken de silme düğmeleri kilitli (DataSourcePanel)
  const clear = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      await clearUsage()
      setStored(undefined)
      setRemembered(false)
      setLastResult(null)
    } catch {
      setError('Veri silinemedi.')
    } finally {
      setBusy(false)
    }
  }, [])

  const records: UsageRecord[] = stored ? stored.records : mockRecords

  return {
    records,
    isSample: !stored,
    lastImportAt: stored?.lastImportAt ?? null,
    loading,
    busy,
    error,
    remembered,
    lastResult,
    importFromPicker: () => importFiles(pickFolderFiles),
    importFromRemembered: () => importFiles(rememberedFolderFiles),
    importFromInput: (files: FileList) => importFiles(async () => jsonlFromInput(files)),
    clear,
  }
}

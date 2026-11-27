// Tarayıcı belirli bir klasörü seçtiremez (gizlilik kuralı); bu yüzden klasörün yeri değil, içeriği denetlenir.

const HINT = '".claude\\projects" klasörünü seçtiğinden emin ol.'

/** Aktarım kaydedilmeden önce: dosya ya da kullanım kaydı yoksa hata mesajı, sorun yoksa null. */
export function importError(fileCount: number, recordCount: number): string | null {
  if (fileCount === 0) return `Bu klasörde .jsonl dosyası yok. ${HINT}`
  if (recordCount === 0) return `Dosyalarda kullanım kaydı bulunamadı. ${HINT}`
  return null
}

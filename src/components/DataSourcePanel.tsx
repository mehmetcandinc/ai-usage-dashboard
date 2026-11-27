import { useState } from 'react'
import type { useUsageData } from '../hooks/useUsageData'
import { supportsFolderPicker } from '../lib/readFolder'
import { daysSince } from '../lib/usageStore'
import type { UsageRecord } from '../types/usage'

type Props = { data: ReturnType<typeof useUsageData> }

const integer = new Intl.NumberFormat('tr-TR')
const dateTime = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })

/** Claude Code kayıtlarını 30 günde siler; bu sınıra yaklaşınca uyarı güçlenir. */
const STALE_DAYS = 7
const DANGER_DAYS = 25
/** Sayfanın açıldığı an; her çizimde yeni Date() üretilmez */
const openedAt = new Date()

const button =
  'rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50'

function downloadBackup(records: readonly UsageRecord[]) {
  const blob = new Blob([JSON.stringify(records)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `ai-usage-yedek-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(link.href)
}

function ImportButtons({ data }: Props) {
  if (!supportsFolderPicker()) {
    // Yol B: Firefox, Safari
    return (
      <label className={`${button} inline-block cursor-pointer`}>
        Klasörü seç
        <input
          type="file"
          // @ts-expect-error webkitdirectory standart tiplerde yok ama tüm tarayıcılarda çalışır
          webkitdirectory=""
          className="sr-only"
          disabled={data.busy}
          onChange={(e) => e.target.files && data.importFromInput(e.target.files)}
        />
      </label>
    )
  }
  return (
    <>
      {data.remembered && (
        <button className={button} disabled={data.busy} onClick={data.importFromRemembered}>
          Yenile
        </button>
      )}
      <button className={button} disabled={data.busy} onClick={data.importFromPicker}>
        {data.remembered ? 'Başka klasör seç' : 'Klasörü seç'}
      </button>
    </>
  )
}

function DataSourcePanel({ data }: Props) {
  const [confirmClear, setConfirmClear] = useState(false)
  if (data.loading) return null

  const age = data.lastImportAt ? daysSince(data.lastImportAt, openedAt) : null

  return (
    <section aria-label="Veri kaynağı" className="mt-4 rounded-lg border border-slate-800 bg-slate-900 p-4 text-sm">
      {data.isSample ? (
        <>
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-200">
            <strong>⚠ Örnek veri:</strong> Bu sayılar gerçek kullanım değildir. Kendi Claude Code kullanımını
            görmek için klasörünü aktar.
          </p>
          <h2 className="mt-4 font-semibold">Neden bu panel? Yapay zekâya sormak yetmez mi?</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-300">
            <li>
              <strong>Gerçek sayı:</strong> Token'ları kendi kayıtlarından tek tek sayar; tahmin etmez, aynı
              çağrıyı iki kez saymaz.
            </li>
            <li>
              <strong>Veri bu tarayıcıdan çıkmaz:</strong> Yalnız token, model, tarih ve kimlik okunur; sohbet
              metnin okunmaz, hiçbir sunucuya gönderilmez.
            </li>
            <li>
              <strong>Geçmiş kaybolmaz:</strong> Claude Code kayıtları 30 günde siliyor; panel her aktarımı
              biriktirir.
            </li>
          </ul>
          <h2 className="mt-4 font-semibold">Nasıl aktarılır? (yaklaşık 1 dakika)</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
            <li>Aşağıdaki "Klasörü seç" düğmesine bas.</li>
            <li>
              Şu klasörü seç: Windows'ta <code className="text-slate-100">C:\Users\&lt;adın&gt;\.claude\projects</code>,
              Mac/Linux'ta <code className="text-slate-100">~/.claude/projects</code> (Mac'te gizli klasörleri
              görmek için Cmd+Shift+.).
            </li>
            <li>Tarayıcı izin isterse "Görüntüle" / "Yükle" de.</li>
          </ol>
        </>
      ) : (
        <p className="text-slate-300">
          <strong className="text-slate-100">Gerçek veri (Claude Code)</strong> ·{' '}
          {integer.format(data.records.length)} çağrı · son aktarım {dateTime.format(new Date(data.lastImportAt!))}
        </p>
      )}

      {age !== null && age >= STALE_DAYS && (
        <p role="alert" className={`mt-3 ${age >= DANGER_DAYS ? 'text-red-300' : 'text-amber-300'}`}>
          ⚠ {age} gündür güncellenmedi.
          {age >= DANGER_DAYS && ' Claude Code 30 günden eski kayıtları siliyor; şimdi yenilemezsen bazı günler kaybolabilir.'}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ImportButtons data={data} />
        {!data.isSample && (
          <>
            <button className={button} onClick={() => downloadBackup(data.records)}>
              Yedek indir
            </button>
            {confirmClear ? (
              <>
                <span className="text-red-300">Tüm aktarılan veri silinsin mi?</span>
                <button
                  className={`${button} border-red-700 text-red-200`}
                  disabled={data.busy}
                  onClick={() => data.clear().then(() => setConfirmClear(false))}
                >
                  Evet, sil
                </button>
                <button className={button} onClick={() => setConfirmClear(false)}>
                  Vazgeç
                </button>
              </>
            ) : (
              <button className={button} disabled={data.busy} onClick={() => setConfirmClear(true)}>
                Verimi kaldır
              </button>
            )}
          </>
        )}
        {data.busy && <span className="text-slate-400">Okunuyor…</span>}
      </div>

      {data.lastResult && (
        <p role="status" className="mt-3 text-emerald-300">
          ✓ {integer.format(data.lastResult.files)} dosya okundu · {integer.format(data.lastResult.added)} yeni çağrı ·
          toplam {integer.format(data.lastResult.total)}
        </p>
      )}
      {data.error && (
        <p role="alert" className="mt-3 text-red-300">
          {data.error}
        </p>
      )}
    </section>
  )
}

export default DataSourcePanel

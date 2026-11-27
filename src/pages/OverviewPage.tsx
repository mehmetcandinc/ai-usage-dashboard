import { useMemo } from 'react'
import DataSourcePanel from '../components/DataSourcePanel'
import KpiCard from '../components/KpiCard'
import { FALLBACK_DATE } from '../data/fallbackPrices'
import { usePrices } from '../hooks/usePrices'
import { useUsageData } from '../hooks/useUsageData'
import { buildKpiReport, reportTime } from '../lib/kpi'
import type { Provider } from '../types/usage'

/** Sayfanın açıldığı an; Yenile sonrası "şu an" reportTime ile ileri alınır */
const openedAt = new Date()
const DAY_MS = 24 * 60 * 60 * 1000

const usd = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'USD' })
const compact = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('tr-TR')
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 })
const decimal = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

const dateRange = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long' })

const providerName: Record<Provider, string> = {
  anthropic: 'Claude (Anthropic)',
  openai: 'GPT (OpenAI)',
  google: 'Gemini (Google)',
}

const priceLabel = {
  live: 'canlı (LiteLLM)',
  loading: `yedek, ${FALLBACK_DATE} (canlı fiyat yükleniyor)`,
  fallback: `yedek, ${FALLBACK_DATE} (canlı fiyat alınamadı)`,
}

function OverviewPage() {
  const data = useUsageData()
  const { records } = data
  const now = useMemo(() => reportTime(data.lastImportAt, openedAt), [data.lastImportAt])
  const periodStart = new Date(now.getTime() - 30 * DAY_MS)
  // Model listesi yalnız içerik değişince yenilenir; yoksa fiyat her çizimde yeniden çekilirdi
  const modelsKey = [...new Set(records.map((r) => r.model))].sort().join(',')
  // Fiyat listesi tüm modelleri içerir (önceki dönem de fiyatlanır); ekrandaki sayı current.models'tan gelir
  const models = useMemo(() => (modelsKey === '' ? [] : modelsKey.split(',')), [modelsKey])
  const { prices, source } = usePrices(models)
  const { current, providers, previous, change } = useMemo(
    () => buildKpiReport(records, prices, now),
    [records, prices, now],
  )

  const noChange = previous === null ? '— yeterli veri yok' : '— karşılaştırılamıyor'
  const changeText = (value: number | null) =>
    value === null ? noChange : `${percent.format(Math.abs(value))} önceki 30 güne göre`

  return (
    <>
      <h1 className="text-2xl font-bold">Genel Bakış</h1>
      <DataSourcePanel data={data} />
      <p className="mt-4 text-sm text-slate-300">
        Son 30 gün ({dateRange.formatRange(periodStart, now)}) · {providers.length} sağlayıcı,{' '}
        {current.models} model
      </p>
      <p className="mt-1 text-xs text-slate-400">Fiyat: {priceLabel[source]}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Maliyet (API karşılığı)"
          value={usd.format(current.cost)}
          change={change.cost}
          changeText={changeText(change.cost)}
          tone="up-is-bad"
          detail="İki dönem de güncel fiyatla hesaplanır"
        />
        <KpiCard
          label="Token"
          value={compact.format(current.tokens.total)}
          change={change.tokens}
          changeText={changeText(change.tokens)}
          tone="neutral"
          detail={`Girdi ${compact.format(current.tokens.input)} · Çıktı ${compact.format(current.tokens.output)} · Önbellek ${compact.format(current.tokens.cache)}`}
        />
        <KpiCard
          label="İstek"
          value={integer.format(current.requests)}
          change={change.requests}
          changeText={changeText(change.requests)}
          tone="neutral"
        />
        <KpiCard
          label="Hata oranı"
          value={current.errorRate === null ? 'Bilinmiyor' : percent.format(current.errorRate)}
          change={change.errorRate}
          changeText={
            change.errorRate === null
              ? noChange
              : `${decimal.format(Math.abs(change.errorRate) * 100)} puan önceki 30 güne göre`
          }
          tone="up-is-bad"
        />
      </div>

      <div className="mt-6 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-4">
        <table className="w-full text-sm tabular-nums">
          <caption className="mb-3 text-left font-semibold">Sağlayıcıya göre</caption>
          <thead className="text-slate-400">
            <tr>
              <th scope="col" className="pb-2 text-left font-normal">Sağlayıcı</th>
              <th scope="col" className="pb-2 pl-4 text-right font-normal">Maliyet</th>
              <th scope="col" className="pb-2 pl-4 text-right font-normal">Token</th>
              <th scope="col" className="pb-2 pl-4 text-right font-normal">İstek</th>
            </tr>
          </thead>
          <tbody>
            {[
              ...providers.map((p) => ({ name: providerName[p.provider], summary: p.summary })),
              { name: 'Toplam', summary: current },
            ].map(({ name, summary }) => (
              <tr key={name} className="border-t border-slate-800 last:font-semibold">
                <th scope="row" className="py-2 text-left [font-weight:inherit]">{name}</th>
                <td className="py-2 pl-4 text-right">{usd.format(summary.cost)}</td>
                <td className="py-2 pl-4 text-right">{compact.format(summary.tokens.total)}</td>
                <td className="py-2 pl-4 text-right">{integer.format(summary.requests)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {current.unpricedCount > 0 && (
        <p className="mt-4 text-sm text-amber-300">
          ⚠ {integer.format(current.unpricedCount)} çağrının fiyatı bilinmiyor, maliyete dahil değil:{' '}
          {current.unpricedModels.join(', ')}
        </p>
      )}
    </>
  )
}

export default OverviewPage

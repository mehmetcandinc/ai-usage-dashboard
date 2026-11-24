type KpiCardProps = {
  label: string
  value: string
  detail?: string
  /** null: karşılaştırma yapılamıyor */
  change: number | null
  changeText: string
  /** Artış kötü mü (maliyet, hata) yoksa yorumsuz mu (token, istek)? */
  tone: 'up-is-bad' | 'neutral'
}

function KpiCard({ label, value, detail, change, changeText, tone }: KpiCardProps) {
  const arrow = change === null || change === 0 ? '' : change > 0 ? '▲ ' : '▼ '
  const color =
    tone === 'neutral' || change === null || change === 0
      ? 'text-slate-300'
      : change > 0
        ? 'text-red-400'
        : 'text-emerald-400'

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="text-sm text-slate-400">{label}</h2>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className={`mt-2 text-sm ${color}`}>
        {arrow}
        {changeText}
      </p>
      {detail && <p className="mt-1 text-xs text-slate-400">{detail}</p>}
    </div>
  )
}

export default KpiCard

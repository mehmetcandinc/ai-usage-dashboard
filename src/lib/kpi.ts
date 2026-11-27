import type { PriceTable } from '../types/pricing'
import type { Provider, UsageRecord } from '../types/usage'
import { calculateCost } from './cost'

export type PeriodSummary = {
  /** Fiyatı bilinen çağrıların toplamı */
  cost: number
  /** Fiyatı bilinmediği için maliyete katılamayan çağrı sayısı */
  unpricedCount: number
  unpricedModels: string[]
  tokens: { input: number; output: number; cache: number; total: number }
  requests: number
  /** Bu dönemde kullanılan farklı model sayısı */
  models: number
  /** Sonucu bilinen çağrılar içinde hata oranı (0-1); hiçbiri bilinmiyorsa null */
  errorRate: number | null
}

export type KpiReport = {
  current: PeriodSummary
  /** Son dönemin sağlayıcılara dağılımı, maliyeti yüksek olan önde */
  providers: { provider: Provider; summary: PeriodSummary }[]
  /** null: önceki dönemin verisi eksik */
  previous: PeriodSummary | null
  /** Oransal değişim (0.25 = %25); errorRate'te iki oranın farkı. null = hesaplanamaz */
  change: Record<'cost' | 'tokens' | 'requests' | 'errorRate', number | null>
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Aynı çağrı birden çok satırda gelebilir; kaynak + kimlik başına tek kayıt kalır. */
export function dedupeRecords(records: readonly UsageRecord[]): UsageRecord[] {
  const byId = new Map<string, UsageRecord>()
  for (const record of records) {
    const key = `${record.source}:${record.id}`
    const existing = byId.get(key)
    if (!existing || record.outputTokens > existing.outputTokens) byId.set(key, record)
  }
  return [...byId.values()]
}

export function relativeChange(current: number, previous: number): number | null {
  return previous === 0 ? null : (current - previous) / previous
}

function summarize(records: readonly UsageRecord[], prices: PriceTable): PeriodSummary {
  let cost = 0
  let unpricedCount = 0
  const unpricedModels = new Set<string>()
  const tokens = { input: 0, output: 0, cache: 0, total: 0 }
  let known = 0
  let errors = 0

  for (const r of records) {
    const recordCost = calculateCost(r, prices)
    if (recordCost === null) {
      unpricedCount++
      unpricedModels.add(r.model)
    } else {
      cost += recordCost
    }
    tokens.input += r.inputTokens
    tokens.output += r.outputTokens
    tokens.cache += r.cachedTokens + r.cacheWrite5mTokens + r.cacheWrite1hTokens
    if (r.status !== 'unknown') known++
    if (r.status === 'error') errors++
  }
  tokens.total = tokens.input + tokens.output + tokens.cache

  return {
    cost,
    unpricedCount,
    unpricedModels: [...unpricedModels],
    tokens,
    requests: records.length,
    models: new Set(records.map((r) => r.model)).size,
    errorRate: known === 0 ? null : errors / known,
  }
}

function summarizeByProvider(records: readonly UsageRecord[], prices: PriceTable): KpiReport['providers'] {
  return [...new Set(records.map((r) => r.provider))]
    .map((provider) => ({
      provider,
      summary: summarize(
        records.filter((r) => r.provider === provider),
        prices,
      ),
    }))
    .sort((a, b) => b.summary.cost - a.summary.cost)
}

/**
 * Raporun "şu an"ı: son aktarım sayfa açıldıktan sonraysa o an, değilse sayfanın açıldığı an.
 * Sabit bir "şu an" kullanılsaydı Yenile ile gelen yeni çağrılar KPI'lara girmezdi.
 */
export function reportTime(lastImportAt: string | null, openedAt: Date): Date {
  if (lastImportAt === null) return openedAt
  return new Date(Math.max(Date.parse(lastImportAt), openedAt.getTime()))
}

/** Son `days` gün ile ondan önceki `days` günü karşılaştırır. */
export function buildKpiReport(
  records: readonly UsageRecord[],
  prices: PriceTable,
  now: Date,
  days = 30,
): KpiReport {
  const end = now.getTime()
  const middle = end - days * DAY_MS
  const start = middle - days * DAY_MS
  const timed = dedupeRecords(records).map((record) => ({ record, time: Date.parse(record.timestamp) }))
  // (from, to]: sınırdaki kayıt yalnız bir döneme girer
  const inRange = (from: number, to: number) =>
    timed.filter(({ time }) => time > from && time <= to).map(({ record }) => record)

  const currentRecords = inRange(middle, end)
  const current = summarize(currentRecords, prices)
  const providers = summarizeByProvider(currentRecords, prices)
  // Veri, önceki dönemin ilk gününde başlamış olmalı; yoksa karşılaştırma yanıltır
  const hasPrevious = timed.some(({ time }) => time <= start + DAY_MS)
  if (!hasPrevious) {
    return {
      current,
      providers,
      previous: null,
      change: { cost: null, tokens: null, requests: null, errorRate: null },
    }
  }

  const previous = summarize(inRange(start, middle), prices)
  const allPriced = current.unpricedCount === 0 && previous.unpricedCount === 0
  return {
    current,
    providers,
    previous,
    change: {
      cost: allPriced ? relativeChange(current.cost, previous.cost) : null,
      tokens: relativeChange(current.tokens.total, previous.tokens.total),
      requests: relativeChange(current.requests, previous.requests),
      errorRate:
        current.errorRate === null || previous.errorRate === null
          ? null
          : current.errorRate - previous.errorRate,
    },
  }
}

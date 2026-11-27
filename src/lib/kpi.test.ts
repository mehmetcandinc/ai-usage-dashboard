import { describe, expect, test } from 'vitest'
import { FALLBACK_PRICES } from '../data/fallbackPrices'
import { generateMockUsage } from '../data/mockUsage'
import type { UsageRecord } from '../types/usage'
import { buildKpiReport, dedupeRecords, relativeChange, reportTime } from './kpi'
import { makeRecord } from './testRecord'

describe('reportTime (Yenile sonrası "şu an")', () => {
  test('sayfa açıldıktan sonra gelen çağrı, yenileyince KPI\'ya girer', () => {
    const openedAt = new Date('2026-11-27T10:00:00.000Z') // sayfa 10:00'da açıldı
    const records = [
      makeRecord({ id: 'eski', timestamp: '2026-11-27T09:00:00.000Z' }),
      makeRecord({ id: 'yeni', timestamp: '2026-11-27T11:00:00.000Z' }), // açıldıktan sonra
    ]
    const lastImportAt = '2026-11-27T12:00:00.000Z' // 12:00'de Yenile'ye basıldı
    const r = buildKpiReport(records, FALLBACK_PRICES, reportTime(lastImportAt, openedAt))
    expect(r.current.requests).toBe(2)
  })
  test('aktarım yoksa (örnek veri) sayfanın açıldığı an kullanılır', () => {
    const openedAt = new Date('2026-11-27T10:00:00.000Z')
    expect(reportTime(null, openedAt)).toEqual(openedAt)
  })
})

const now = new Date('2026-11-30T00:00:00.000Z')
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString()
const report = (records: UsageRecord[]) => buildKpiReport(records, FALLBACK_PRICES, now)

describe('dedupeRecords', () => {
  test('aynı kimlik bir kez sayılır, çıktısı büyük olan kalır', () => {
    const result = dedupeRecords([5, 9, 3].map((outputTokens) => makeRecord({ outputTokens })))
    expect(result.map((r) => r.outputTokens)).toEqual([9])
  })
  test('farklı kimlikler korunur', () => {
    expect(dedupeRecords([makeRecord({ id: 'a' }), makeRecord({ id: 'b' })])).toHaveLength(2)
  })
  test('kaynak farklıysa aynı kimlik ayrı çağrıdır', () => {
    expect(dedupeRecords([makeRecord(), makeRecord({ source: 'claude-code' })])).toHaveLength(2)
  })
})

describe('relativeChange', () => {
  test('artış', () => expect(relativeChange(125, 100)).toBe(0.25))
  test('düşüş', () => expect(relativeChange(50, 100)).toBe(-0.5))
  test('önceki 0 ise null', () => expect(relativeChange(5, 0)).toBeNull())
})

describe('model sayısı (dönemde kullanılan farklı model)', () => {
  test('yalnız son 30 günün modelleri sayılır, tekrar eden model bir kez', () => {
    const r = report([
      makeRecord({ id: 'a', model: 'claude-opus-5-5', timestamp: daysAgo(1) }),
      makeRecord({ id: 'b', model: 'claude-opus-5-5', timestamp: daysAgo(2) }),
      makeRecord({ id: 'c', model: 'gpt-5', timestamp: daysAgo(3) }),
      makeRecord({ id: 'd', model: 'gemini-3-pro', timestamp: daysAgo(45) }), // önceki dönem
    ])
    expect(r.current.models).toBe(2)
  })
  test('kayıt yoksa 0 model', () => {
    expect(report([]).current.models).toBe(0)
  })
})

describe('buildKpiReport', () => {
  test('elle hesaplanan örnek', () => {
    const b = makeRecord({
      id: 'b',
      timestamp: daysAgo(1),
      cacheWrite1hTokens: 250_000, // $2
      cachedTokens: 5_000_000, // $1
      status: 'error',
    })
    const r = report([
      makeRecord({ id: 'p', timestamp: daysAgo(59.5), inputTokens: 1_000_000 }), // önceki: $4
      makeRecord({ id: 'a', timestamp: daysAgo(2), inputTokens: 1_000_000, outputTokens: 100_000 }), // $6
      b,
      { ...b }, // tekrar eden satır
    ])
    expect(r.current.cost).toBeCloseTo(9, 8)
    expect(r.current.tokens).toEqual({
      input: 1_000_000,
      output: 100_000,
      cache: 5_250_000,
      total: 6_350_000,
    })
    expect(r.current.requests).toBe(2)
    expect(r.current.errorRate).toBe(0.5)
    expect(r.change.cost).toBeCloseTo(1.25, 8) // 9 / 4 - 1
    expect(r.change.tokens).toBeCloseTo(5.35, 8)
    expect(r.change.requests).toBe(1)
    expect(r.change.errorRate).toBe(0.5)
  })
  test('tam 30 gün önceki kayıt önceki döneme girer', () => {
    const r = report([
      makeRecord({ id: 'x', timestamp: daysAgo(59.5) }),
      makeRecord({ id: 'y', timestamp: daysAgo(30) }),
    ])
    expect(r.current.requests).toBe(0)
    expect(r.previous?.requests).toBe(2)
  })
  test('gelecekteki ve 60 günden eski kayıtlar sayılmaz', () => {
    const r = report([
      makeRecord({ id: 'x', timestamp: daysAgo(-1) }),
      makeRecord({ id: 'y', timestamp: daysAgo(61) }),
    ])
    expect(r.current.requests).toBe(0)
    expect(r.previous?.requests).toBe(0)
    expect(r.change.requests).toBeNull()
  })
  test('önceki dönem eksikse karşılaştırma yapılmaz', () => {
    const r = report([
      makeRecord({ id: 'x', timestamp: daysAgo(40) }),
      makeRecord({ id: 'y', timestamp: daysAgo(1) }),
    ])
    expect(r.previous).toBeNull()
    expect(r.change).toEqual({ cost: null, tokens: null, requests: null, errorRate: null })
  })
  test('fiyatsız model bildirilir, maliyet değişimi verilmez', () => {
    const r = report([
      makeRecord({ id: 'p', timestamp: daysAgo(59.5), inputTokens: 100 }),
      makeRecord({ id: 'a', timestamp: daysAgo(1), model: 'gizemli', inputTokens: 100 }),
    ])
    expect(r.current.unpricedCount).toBe(1)
    expect(r.current.unpricedModels).toEqual(['gizemli'])
    expect(r.change.cost).toBeNull()
    expect(r.change.requests).toBe(0)
  })
  test('sonucu bilinmeyen çağrı hata oranına katılmaz', () => {
    const r = report([
      makeRecord({ id: 'a', timestamp: daysAgo(1), status: 'unknown' }),
      makeRecord({ id: 'b', timestamp: daysAgo(1), status: 'error' }),
    ])
    expect(r.current.errorRate).toBe(1)
  })
  test('hiçbir sonuç bilinmiyorsa hata oranı null', () => {
    const r = report([makeRecord({ timestamp: daysAgo(1), status: 'unknown' })])
    expect(r.current.errorRate).toBeNull()
  })
})

describe('sağlayıcı dağılımı', () => {
  test('yalnız son dönemi, maliyeti yüksek olan önde verir', () => {
    const r = report([
      makeRecord({ id: 'eski', timestamp: daysAgo(59.5), provider: 'google', model: 'gemini-2.5-pro' }),
      makeRecord({ id: 'o', timestamp: daysAgo(1), provider: 'openai', model: 'gpt-5', inputTokens: 1_000_000 }), // $1,25
      makeRecord({ id: 'a', timestamp: daysAgo(1), inputTokens: 1_000_000 }), // $4
    ])
    expect(r.providers.map((p) => p.provider)).toEqual(['anthropic', 'openai'])
    expect(r.providers[1].summary.cost).toBeCloseTo(1.25, 8)
  })
  test('satırların toplamı genel toplama eşit', () => {
    const r = report(generateMockUsage({ endDate: now }))
    const sum = (pick: (s: typeof r.current) => number) =>
      r.providers.reduce((total, p) => total + pick(p.summary), 0)
    expect(r.providers).toHaveLength(3)
    expect(sum((s) => s.cost)).toBeCloseTo(r.current.cost, 8)
    expect(sum((s) => s.tokens.total)).toBe(r.current.tokens.total)
    expect(sum((s) => s.requests)).toBe(r.current.requests)
  })
})

describe('mock veri', () => {
  const mock = generateMockUsage({ endDate: now })
  test('varsayılan gün sayısı karşılaştırmaya yeter', () => {
    expect(report(mock).change.cost).not.toBeNull()
  })
  test('önbelleğe yalnız Anthropic modelleri yazar', () => {
    const writers = mock.filter((r) => r.cacheWrite5mTokens > 0 || r.cacheWrite1hTokens > 0)
    expect(new Set(writers.map((r) => r.provider))).toEqual(new Set(['anthropic']))
  })
})

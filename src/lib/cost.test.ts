import { describe, expect, test } from 'vitest'
import type { PriceTable } from '../types/pricing'
import type { UsageRecord } from '../types/usage'
import { calculateCost } from './cost'
import { makeRecord } from './testRecord'

const prices: PriceTable = {
  m: {
    input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8,
    longContext: {
      aboveTokens: 100_000,
      rates: { input: 8, output: 40, cacheRead: 0.4, cacheWrite5m: 10, cacheWrite1h: 16 },
    },
  },
  noCache: { input: 1, output: 2, cacheRead: null, cacheWrite5m: null, cacheWrite1h: null },
}
const cost = (o: Partial<UsageRecord>) => calculateCost(makeRecord({ model: 'm', ...o }), prices)

// Elle hesap: token × fiyat / 1.000.000
describe('calculateCost', () => {
  test.each<[string, Partial<UsageRecord>, number]>([
    ['girdi', { inputTokens: 1000 }, 0.004],
    ['çıktı', { outputTokens: 1000 }, 0.02],
    ['önbellek okuma', { cachedTokens: 1000 }, 0.0002],
    ['önbellek yazma 5 dk', { cacheWrite5mTokens: 1000 }, 0.005],
    ['önbellek yazma 1 saat', { cacheWrite1hTokens: 1000 }, 0.008],
    ['girdi + çıktı', { inputTokens: 1000, outputTokens: 1000 }, 0.024],
    ['sınırdaki girdi normal tarife', { inputTokens: 100_000 }, 0.4],
    // 60.000×8 + 50.000×0,4 = 0,48 + 0,02
    ['önbellek dahil sınırı aşan girdi uzun tarife', { inputTokens: 60_000, cachedTokens: 50_000 }, 0.5],
  ])('%s', (_name, record, expected) => {
    expect(cost(record)).toBeCloseTo(expected, 10)
  })

  test('bilinmeyen model 0 değil null', () => {
    expect(cost({ model: 'yok', inputTokens: 1 })).toBeNull()
  })
  test('toString gibi adlar model sayılmaz', () => {
    expect(cost({ model: 'toString', inputTokens: 1 })).toBeNull()
  })
  test('kullanılan token türünün fiyatı yoksa null', () => {
    expect(cost({ model: 'noCache', cachedTokens: 5 })).toBeNull()
  })
  test('fiyatsız tür kullanılmadıysa hesaplanır', () => {
    expect(cost({ model: 'noCache', inputTokens: 1_000_000 })).toBe(1)
  })
})

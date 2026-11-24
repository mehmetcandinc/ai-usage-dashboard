import type { PriceTable } from '../types/pricing'
import type { UsageRecord } from '../types/usage'

/** Çağrının API fiyatıyla karşılığı (USD). Fiyatı bilinmiyorsa 0 değil null döner. */
export function calculateCost(record: UsageRecord, prices: PriceTable): number | null {
  if (!Object.hasOwn(prices, record.model)) return null
  const price = prices[record.model]

  const { inputTokens, outputTokens, cachedTokens, cacheWrite5mTokens, cacheWrite1hTokens } = record
  const totalInput = inputTokens + cachedTokens + cacheWrite5mTokens + cacheWrite1hTokens
  const isLong = price.longContext !== undefined && totalInput > price.longContext.aboveTokens
  const rates = isLong && price.longContext ? price.longContext.rates : price

  const parts: [tokens: number, rate: number | null][] = [
    [inputTokens, rates.input],
    [outputTokens, rates.output],
    [cachedTokens, rates.cacheRead],
    [cacheWrite5mTokens, rates.cacheWrite5m],
    [cacheWrite1hTokens, rates.cacheWrite1h],
  ]

  let total = 0
  for (const [tokens, rate] of parts) {
    if (tokens === 0) continue
    if (rate === null) return null
    total += tokens * rate
  }
  return total / 1_000_000
}

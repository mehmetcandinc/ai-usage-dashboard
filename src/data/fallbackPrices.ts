import type { PriceTable } from '../types/pricing'

// Yedek fiyat tablosu: canlı fiyat alınamazsa kullanılır. Testler de bunu kullanır.
// Kaynak: LiteLLM model_prices_and_context_window.json (1M token başına USD).
export const FALLBACK_DATE = '2026-11-24'

const noCacheWrite = { cacheWrite5m: null, cacheWrite1h: null }

export const FALLBACK_PRICES: PriceTable = {
  'claude-haiku-5-5': {
    input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2,
    longContext: {
      aboveTokens: 100_000,
      rates: { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1 },
    },
  },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
  'gpt-5-nano': { input: 0.05, output: 0.4, cacheRead: 0.005, ...noCacheWrite },
  'gpt-5-mini': { input: 0.25, output: 2, cacheRead: 0.025, ...noCacheWrite },
  'gpt-5': { input: 1.25, output: 10, cacheRead: 0.125, ...noCacheWrite },
  'gemini-2.5-flash-lite': { input: 0.1, output: 0.4, cacheRead: 0.01, ...noCacheWrite },
  'gemini-2.5-flash': { input: 0.3, output: 2.5, cacheRead: 0.03, ...noCacheWrite },
  'gemini-2.5-pro': {
    input: 1.25, output: 10, cacheRead: 0.125, ...noCacheWrite,
    longContext: {
      aboveTokens: 200_000,
      rates: { input: 2.5, output: 15, cacheRead: 0.25, ...noCacheWrite },
    },
  },
}

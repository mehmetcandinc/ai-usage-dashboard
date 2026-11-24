import { FALLBACK_PRICES } from '../data/fallbackPrices'
import type { ModelPrice, PriceTable, Rates } from '../types/pricing'

const LITELLM_URL =
  'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json'

const FIELDS: Record<keyof Rates, string> = {
  input: 'input_cost_per_token',
  output: 'output_cost_per_token',
  cacheRead: 'cache_read_input_token_cost',
  cacheWrite5m: 'cache_creation_input_token_cost',
  cacheWrite1h: 'cache_creation_input_token_cost_above_1hr',
}

type RawEntry = Record<string, unknown>

const isObject = (value: unknown): value is RawEntry => typeof value === 'object' && value !== null

/** Alanları okur; eksik alan null olur, bozuk alan varsa tümü geçersizdir (undefined). */
function readFields(entry: RawEntry, suffix = ''): Record<keyof Rates, number | null> | undefined {
  const result = { input: null, output: null, cacheRead: null, cacheWrite5m: null, cacheWrite1h: null } as Record<
    keyof Rates,
    number | null
  >
  for (const key of Object.keys(FIELDS) as (keyof Rates)[]) {
    const value = entry[FIELDS[key] + suffix]
    if (value === undefined || value === null) continue
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined
    result[key] = value * 1_000_000
  }
  return result
}

function parseEntry(entry: unknown): ModelPrice | undefined {
  if (!isObject(entry)) return undefined
  const base = readFields(entry)
  if (!base?.input || !base.output) return undefined
  const rates: Rates = { ...base, input: base.input, output: base.output }

  const thresholds = Object.keys(entry).flatMap((key) => {
    const match = /^input_cost_per_token_above_(\d+)k_tokens$/.exec(key)
    return match ? [Number(match[1])] : []
  })
  if (thresholds.length === 0) return rates

  const k = Math.min(...thresholds)
  const long = readFields(entry, `_above_${k}k_tokens`)
  if (!long) return undefined
  return {
    ...rates,
    longContext: {
      aboveTokens: k * 1000,
      // Uzun tarifede verilmeyen tür normal fiyatta kalır
      rates: {
        input: long.input ?? rates.input,
        output: long.output ?? rates.output,
        cacheRead: long.cacheRead ?? rates.cacheRead,
        cacheWrite5m: long.cacheWrite5m ?? rates.cacheWrite5m,
        cacheWrite1h: long.cacheWrite1h ?? rates.cacheWrite1h,
      },
    },
  }
}

/** LiteLLM verisinden yalnız istenen ve geçerli modelleri alır. */
export function parseLiteLLM(raw: unknown, models: readonly string[]): PriceTable {
  const table: PriceTable = {}
  if (!isObject(raw)) return table
  for (const model of models) {
    const price = Object.hasOwn(raw, model) ? parseEntry(raw[model]) : undefined
    if (price) table[model] = price
  }
  return table
}

/** Canlı fiyatları getirir. Yedekteki modellerden biri eksik/bozuksa tümünü reddeder. */
export async function fetchLivePrices(
  extraModels: readonly string[],
  fetchFn: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<PriceTable> {
  const response = await fetchFn(LITELLM_URL, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`Fiyat dosyası alınamadı: HTTP ${response.status}`)

  const required = Object.keys(FALLBACK_PRICES)
  const table = parseLiteLLM(await response.json(), [...new Set([...required, ...extraModels])])
  const missing = required.filter((model) => !Object.hasOwn(table, model))
  if (missing.length > 0) throw new Error(`Geçerli fiyat yok: ${missing.join(', ')}`)
  return table
}

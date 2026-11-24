import { describe, expect, test } from 'vitest'
import { FALLBACK_PRICES } from '../data/fallbackPrices'
import { MODEL_CATALOG } from '../data/models'
import { fetchLivePrices, parseLiteLLM } from './prices'

const good = { input_cost_per_token: 0.000004, output_cost_per_token: 0.00002 }
const allGood = (): Record<string, unknown> =>
  Object.fromEntries(Object.keys(FALLBACK_PRICES).map((m) => [m, good]))
const respond = (body: unknown, status = 200) => async () =>
  new Response(JSON.stringify(body), { status })

test('yedek tabloda katalogdaki her model var', () => {
  for (const { model } of MODEL_CATALOG) expect(FALLBACK_PRICES).toHaveProperty([model])
})

describe('parseLiteLLM', () => {
  test('token başına fiyatı 1M token fiyatına çevirir', () => {
    const raw = {
      m: {
        ...good,
        cache_read_input_token_cost: 2e-7,
        cache_creation_input_token_cost: 0.000005,
        cache_creation_input_token_cost_above_1hr: 0.000008,
      },
    }
    const { m } = parseLiteLLM(raw, ['m'])
    expect(m.input).toBeCloseTo(4)
    expect(m.output).toBeCloseTo(20)
    expect(m.cacheRead).toBeCloseTo(0.2)
    expect(m.cacheWrite5m).toBeCloseTo(5)
    expect(m.cacheWrite1h).toBeCloseTo(8)
    expect(m.longContext).toBeUndefined()
  })
  test('uzun girdi tarifesini okur', () => {
    const raw = {
      m: {
        ...good,
        input_cost_per_token_above_200k_tokens: 0.000008,
        output_cost_per_token_above_200k_tokens: 0.00004,
        cache_creation_input_token_cost_above_1hr_above_200k_tokens: 0.000016,
      },
    }
    const { m } = parseLiteLLM(raw, ['m'])
    expect(m.longContext?.aboveTokens).toBe(200_000)
    expect(m.longContext?.rates.input).toBeCloseTo(8)
    expect(m.longContext?.rates.output).toBeCloseTo(40)
    expect(m.longContext?.rates.cacheWrite1h).toBeCloseTo(16)
  })
  test('eksik önbellek fiyatı null olur', () => {
    expect(parseLiteLLM({ m: good }, ['m']).m.cacheRead).toBeNull()
  })
  test.each([
    ['metin', '4'],
    ['negatif', -1],
    ['sıfır', 0],
    ['eksik', undefined],
  ])('geçersiz girdi fiyatı (%s) alınmaz', (_name, value) => {
    expect(parseLiteLLM({ m: { ...good, input_cost_per_token: value } }, ['m'])).toEqual({})
  })
  test('bozuk önbellek fiyatı modeli geçersiz kılar', () => {
    expect(parseLiteLLM({ m: { ...good, cache_read_input_token_cost: 'x' } }, ['m'])).toEqual({})
  })
  test.each([[null], ['x'], [7]])('nesne olmayan veri (%s) boş tablo verir', (raw) => {
    expect(parseLiteLLM(raw, ['m'])).toEqual({})
  })
})

describe('fetchLivePrices', () => {
  test('geçerli veride ek modelleri de getirir', async () => {
    const table = await fetchLivePrices(['ek'], respond({ ...allGood(), ek: good }))
    expect(table.ek.input).toBeCloseTo(4)
    expect(table['gpt-5'].input).toBeCloseTo(4)
  })
  test('bilinmeyen ek model canlı tabloyu engellemez', async () => {
    const table = await fetchLivePrices(['yok'], respond(allGood()))
    expect(table).not.toHaveProperty('yok')
  })
  test('yedekteki bir model eksikse reddeder', async () => {
    const body = allGood()
    delete body['gpt-5']
    await expect(fetchLivePrices([], respond(body))).rejects.toThrow('gpt-5')
  })
  test('HTTP hatasında reddeder', async () => {
    await expect(fetchLivePrices([], respond(allGood(), 500))).rejects.toThrow('500')
  })
})

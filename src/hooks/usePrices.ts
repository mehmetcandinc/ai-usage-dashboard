import { useEffect, useState } from 'react'
import { FALLBACK_PRICES } from '../data/fallbackPrices'
import { fetchLivePrices } from '../lib/prices'
import type { PriceTable } from '../types/pricing'

type PriceState = { prices: PriceTable; source: 'live' | 'loading' | 'fallback' }

/**
 * Yedek tabloyla hemen başlar, canlı fiyat gelince onunla değiştirir.
 * `extraModels` sabit bir dizi olmalı (her çizimde yeniden üretilmemeli).
 * 1.8'de TanStack Query'ye taşınacak.
 */
export function usePrices(extraModels: readonly string[]): PriceState {
  const [state, setState] = useState<PriceState>({ prices: FALLBACK_PRICES, source: 'loading' })

  useEffect(() => {
    let active = true
    fetchLivePrices(extraModels)
      .then((prices) => {
        if (active) setState({ prices, source: 'live' })
      })
      .catch((error: unknown) => {
        console.warn('Canlı fiyat alınamadı, yedek tablo kullanılıyor.', error)
        if (active) setState({ prices: FALLBACK_PRICES, source: 'fallback' })
      })
    return () => {
      active = false
    }
  }, [extraModels])

  return state
}

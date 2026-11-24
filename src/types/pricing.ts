/** Fiyatlar: 1 milyon token başına ABD doları. null = sağlayıcı bu tür için fiyat vermiyor. */
export type Rates = {
  input: number
  output: number
  cacheRead: number | null
  cacheWrite5m: number | null
  cacheWrite1h: number | null
}

export type ModelPrice = Rates & {
  /** Toplam girdi bu sınırı aşarsa çağrının tamamı bu tarifeyle hesaplanır */
  longContext?: { aboveTokens: number; rates: Rates }
}

export type PriceTable = Record<string, ModelPrice>

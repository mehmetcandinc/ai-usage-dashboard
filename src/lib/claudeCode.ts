import { MODEL_CATALOG } from '../data/models'
import type { Tier, UsageRecord } from '../types/usage'
import { dedupeRecords } from './kpi'

// Claude Code yerel kayıtlarını (~/.claude/projects/**/*.jsonl) ortak kayıt biçimine çevirir.
// GİZLİLİK: Yalnız aşağıda adı geçen alanlar okunur. Sohbet metni, klasör yolu, dal adı
// gibi alanlar hiç kopyalanmaz (bkz. claudeCode.test.ts, "sonuca hiç girmez" testi).

function tierOf(model: string): Tier {
  const known = MODEL_CATALOG.find((m) => m.model === model)
  if (known) return known.tier
  if (model.includes('haiku')) return 'basic'
  if (model.includes('sonnet')) return 'mid'
  return 'pro'
}

/** Geçerli token sayısı mı? (eksikse 0 sayılır, bozuksa null) */
function tokens(value: unknown): number | null {
  if (value === undefined) return 0
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

/** Bir kayıt satırını çevirir; kullanım bilgisi yoksa veya bozuksa null döner. */
export function parseClaudeCodeLine(line: string): UsageRecord | null {
  if (!line.trim()) return null
  let row: any
  try {
    row = JSON.parse(line)
  } catch {
    return null
  }

  const message = row?.message
  const usage = message?.usage
  if (!usage || typeof message.id !== 'string' || typeof message.model !== 'string') return null
  if (message.model.startsWith('<')) return null // "<synthetic>": gerçek API çağrısı değil
  if (typeof row.timestamp !== 'string' || Number.isNaN(Date.parse(row.timestamp))) return null

  const breakdown = usage.cache_creation
  const values = [
    tokens(usage.input_tokens),
    tokens(usage.output_tokens),
    tokens(usage.cache_read_input_tokens),
    // Ayrıntı yoksa önbelleğe yazmanın tamamı 5 dakikalık sayılır (eski kayıtlar)
    breakdown ? tokens(breakdown.ephemeral_5m_input_tokens) : tokens(usage.cache_creation_input_tokens),
    breakdown ? tokens(breakdown.ephemeral_1h_input_tokens) : 0,
  ]
  if (values.includes(null)) return null
  const [input, output, cacheRead, write5m, write1h] = values as number[]

  return {
    id: `${message.id}:${row.requestId}`,
    timestamp: row.timestamp,
    provider: 'anthropic',
    model: message.model,
    tier: tierOf(message.model),
    inputTokens: input,
    outputTokens: output,
    cachedTokens: cacheRead,
    cacheWrite5mTokens: write5m,
    cacheWrite1hTokens: write1h,
    status: 'unknown', // Claude Code kayıtlarında hata işareti yok
    source: 'claude-code',
  }
}

/** Birden çok dosyanın metnini çevirir; aynı çağrı tek kayıt olur. */
export function parseClaudeCodeTexts(texts: readonly string[]): UsageRecord[] {
  const records: UsageRecord[] = []
  for (const text of texts) {
    for (const line of text.split('\n')) {
      const record = parseClaudeCodeLine(line)
      if (record) records.push(record)
    }
  }
  return dedupeRecords(records)
}

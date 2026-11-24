import type { UsageRecord } from '../types/usage'

/** Testler için kayıt üretir; yalnız testlerde kullanılır. */
export function makeRecord(overrides: Partial<UsageRecord> = {}): UsageRecord {
  return {
    id: 'r1',
    timestamp: '2026-11-20T12:00:00.000Z',
    provider: 'anthropic',
    model: 'claude-opus-5-5',
    tier: 'pro',
    inputTokens: 0,
    outputTokens: 0,
    cachedTokens: 0,
    cacheWrite5mTokens: 0,
    cacheWrite1hTokens: 0,
    status: 'success',
    source: 'mock',
    ...overrides,
  }
}

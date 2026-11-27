import { describe, expect, it } from 'vitest'
import { daysSince, mergeImport } from './usageStore'
import { makeRecord } from './testRecord'

describe('mergeImport', () => {
  it('ilk aktarımda yeni kayıtları ve aktarım zamanını saklar', () => {
    const now = new Date('2026-11-27T10:00:00.000Z')
    const result = mergeImport(undefined, [makeRecord({ id: 'a' })], now)
    expect(result.records.map((r) => r.id)).toEqual(['a'])
    expect(result.lastImportAt).toBe('2026-11-27T10:00:00.000Z')
  })

  it('eski kayıtları korur, aynı çağrıyı iki kez saymaz', () => {
    const now = new Date('2026-11-27T10:00:00.000Z')
    const stored = { records: [makeRecord({ id: 'a' }), makeRecord({ id: 'b' })], lastImportAt: 'x' }
    // Claude Code 30 günden eski dosyayı silmiş: "a" artık klasörde yok ama panelde kalmalı
    const result = mergeImport(stored, [makeRecord({ id: 'b' }), makeRecord({ id: 'c' })], now)
    expect(result.records.map((r) => r.id).sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('daysSince', () => {
  it('tam gün sayısını verir', () => {
    expect(daysSince('2026-11-20T10:00:00.000Z', new Date('2026-11-27T09:00:00.000Z'))).toBe(6)
    expect(daysSince('2026-11-20T10:00:00.000Z', new Date('2026-11-27T10:00:00.000Z'))).toBe(7)
  })
})

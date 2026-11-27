import { describe, expect, it } from 'vitest'
import { importError } from './importCheck'

describe('importError (yanlış klasör kontrolü)', () => {
  it('.jsonl dosyası var ama içinden hiç kullanım kaydı çıkmadıysa hata verir', () => {
    expect(importError(3, 0)).toMatch(/kullanım kaydı bulunamadı/)
  })
  it('hiç .jsonl dosyası yoksa hata verir', () => {
    expect(importError(0, 0)).toMatch(/\.jsonl dosyası yok/)
  })
  it('kayıt çıktıysa hata yok', () => {
    expect(importError(3, 120)).toBeNull()
  })
})

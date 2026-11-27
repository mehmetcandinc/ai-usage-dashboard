import { describe, expect, it } from 'vitest'
import { parseClaudeCodeLine, parseClaudeCodeTexts } from './claudeCode'

/** Claude Code kayıt dosyasındaki bir "assistant" satırının sadeleştirilmiş hali */
function line(overrides: Record<string, unknown> = {}, usage: Record<string, unknown> = {}) {
  return JSON.stringify({
    type: 'assistant',
    timestamp: '2026-11-20T12:00:00.000Z',
    requestId: 'req_1',
    cwd: 'C:\\Users\\gizli-kullanici\\gizli-proje',
    gitBranch: 'gizli-dal',
    message: {
      id: 'msg_1',
      model: 'claude-opus-5-5',
      content: [{ type: 'text', text: 'GIZLI-SOHBET-METNI' }],
      usage: {
        input_tokens: 10,
        output_tokens: 20,
        cache_read_input_tokens: 30,
        cache_creation_input_tokens: 40,
        cache_creation: { ephemeral_5m_input_tokens: 15, ephemeral_1h_input_tokens: 25 },
        ...usage,
      },
    },
    ...overrides,
  })
}

describe('parseClaudeCodeLine', () => {
  it('token, model, tarih ve kimliği ortak kayıt biçimine çevirir', () => {
    expect(parseClaudeCodeLine(line())).toEqual({
      id: 'msg_1:req_1',
      timestamp: '2026-11-20T12:00:00.000Z',
      provider: 'anthropic',
      model: 'claude-opus-5-5',
      tier: 'pro',
      inputTokens: 10,
      outputTokens: 20,
      cachedTokens: 30,
      cacheWrite5mTokens: 15,
      cacheWrite1hTokens: 25,
      status: 'unknown',
      source: 'claude-code',
    })
  })

  it('sohbet metni, klasör yolu ve dal adı sonuca hiç girmez', () => {
    const text = JSON.stringify(parseClaudeCodeLine(line()))
    expect(text).not.toContain('GIZLI')
    expect(text).not.toContain('gizli')
  })

  it('önbellek yazma ayrıntısı yoksa toplamı 5 dakikalık sayar', () => {
    const record = parseClaudeCodeLine(line({}, { cache_creation: undefined }))
    expect(record?.cacheWrite5mTokens).toBe(40)
    expect(record?.cacheWrite1hTokens).toBe(0)
  })

  it('katalogda olmayan modelin kademesini adından çıkarır', () => {
    const msg = (model: string) =>
      line({ message: { id: 'm', model, usage: { input_tokens: 1, output_tokens: 1 } } })
    expect(parseClaudeCodeLine(msg('claude-haiku-9'))?.tier).toBe('basic')
    expect(parseClaudeCodeLine(msg('claude-sonnet-9'))?.tier).toBe('mid')
    expect(parseClaudeCodeLine(msg('claude-opus-9'))?.tier).toBe('pro')
  })

  it('kullanım bilgisi olmayan, bozuk veya yapay satırları atlar', () => {
    expect(parseClaudeCodeLine('')).toBeNull()
    expect(parseClaudeCodeLine('{bozuk json')).toBeNull()
    expect(parseClaudeCodeLine(JSON.stringify({ type: 'user', message: { content: 'x' } }))).toBeNull()
    expect(
      parseClaudeCodeLine(line({ message: { id: 'm', model: '<synthetic>', usage: { input_tokens: 0, output_tokens: 0 } } })),
    ).toBeNull()
  })

  it('token sayısı sayı değilse veya negatifse satırı atlar', () => {
    expect(parseClaudeCodeLine(line({}, { output_tokens: 'çok' }))).toBeNull()
    expect(parseClaudeCodeLine(line({}, { input_tokens: -5 }))).toBeNull()
  })
})

describe('parseClaudeCodeTexts', () => {
  it('aynı çağrının tekrar eden satırlarını bir kez sayar', () => {
    const file1 = [line(), line({}, { output_tokens: 99 }), line({ requestId: 'req_2' })].join('\n')
    const file2 = line() // aynı çağrı başka dosyada da olabilir
    const records = parseClaudeCodeTexts([file1, file2])
    expect(records).toHaveLength(2)
    expect(records.find((r) => r.id === 'msg_1:req_1')?.outputTokens).toBe(99)
  })
})

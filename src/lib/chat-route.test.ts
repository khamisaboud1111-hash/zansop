import { describe, expect, it } from 'vitest'
import { isChatId } from './chat-route'

describe('chat route identifiers', () => {
  it('accepts Postgres UUIDs and rejects support slugs and duplicate room parameters', () => {
    expect(isChatId('06ce483d-2cae-45d3-94a0-fe64547cbd2d')).toBe(true)
    expect(isChatId('support')).toBe(false)
    expect(isChatId(undefined)).toBe(false)
    expect(isChatId(['06ce483d-2cae-45d3-94a0-fe64547cbd2d'])).toBe(false)
  })
})

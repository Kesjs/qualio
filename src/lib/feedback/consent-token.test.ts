import { describe, expect, it } from 'vitest'
import { signConsentToken, verifyConsentToken } from './consent-token'

describe('consent-token', () => {
  const feedbackId = '11111111-2222-3333-4444-555555555555'

  it('verifies a freshly signed token', () => {
    const now = 1_700_000_000_000
    const token = signConsentToken(feedbackId, now)
    expect(verifyConsentToken(token, now + 60_000)).toBe(feedbackId)
  })

  it('rejects an expired token', () => {
    const now = 1_700_000_000_000
    const token = signConsentToken(feedbackId, now)
    expect(verifyConsentToken(token, now + 16 * 60 * 1000)).toBeNull()
  })

  it('rejects a tampered token', () => {
    const now = 1_700_000_000_000
    const token = signConsentToken(feedbackId, now)
    const parts = token.split('.')
    const tampered = `${parts[0]}.${parts[1]}.invalid_sig`
    expect(verifyConsentToken(tampered, now + 1000)).toBeNull()
  })
})

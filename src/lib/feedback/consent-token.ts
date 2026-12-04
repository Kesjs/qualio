import { createHmac, timingSafeEqual } from 'node:crypto'

const CONSENT_TTL_MS = 15 * 60 * 1000

function getConsentSecret() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CRON_SECRET || 'qualio-consent-dev-secret'
}

function computeSignature(feedbackId: string, expiresAt: number) {
  return createHmac('sha256', getConsentSecret())
    .update(`${feedbackId}.${expiresAt}`)
    .digest('base64url')
}

export function signConsentToken(feedbackId: string, now = Date.now()) {
  const expiresAt = now + CONSENT_TTL_MS
  const signature = computeSignature(feedbackId, expiresAt)
  return `${feedbackId}.${expiresAt}.${signature}`
}

export function verifyConsentToken(token: string, now = Date.now()): string | null {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [feedbackId, expRaw, signature] = parts
  if (!/^[0-9a-f-]{36}$/i.test(feedbackId)) return null
  const expiresAt = Number(expRaw)
  if (!Number.isFinite(expiresAt) || expiresAt < now) return null

  const expected = computeSignature(feedbackId, expiresAt)
  const actualBuf = Buffer.from(signature, 'utf8')
  const expectedBuf = Buffer.from(expected, 'utf8')
  if (actualBuf.length !== expectedBuf.length) return null
  if (!timingSafeEqual(actualBuf, expectedBuf)) return null
  return feedbackId
}

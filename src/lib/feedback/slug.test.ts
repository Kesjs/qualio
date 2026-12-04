import { describe, expect, it } from 'vitest'
import { normalizeReviewSlug, validateReviewSlug } from './slug'

describe('review link slug', () => {
  it('normalizes accents, spaces and uppercase', () => {
    expect(normalizeReviewSlug('Ma Boutique Préférée !')).toBe('ma-boutique-preferee')
  })

  it('rejects too short or reserved slugs', () => {
    expect(validateReviewSlug('ab')).not.toBeNull()
    expect(validateReviewSlug('admin')).not.toBeNull()
    expect(validateReviewSlug('dashboard')).not.toBeNull()
  })

  it('accepts valid slugs and empty strings', () => {
    expect(validateReviewSlug('')).toBeNull()
    expect(validateReviewSlug('boutique-exemple')).toBeNull()
  })
})

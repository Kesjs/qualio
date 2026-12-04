const RESERVED_SLUGS = new Set([
  'api',
  'admin',
  'avis',
  'login',
  'pricing',
  'produit',
  'exemple',
  'dashboard',
  'onboarding',
  'contact',
  'confidentialite',
  'conditions',
  'mentions-legales',
  'unsubscribe',
  'desinscription',
])

export function normalizeReviewSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
}

export function validateReviewSlug(slug: string): string | null {
  if (!slug) return null
  if (slug.length < 3) return 'Le nom du lien doit contenir au moins 3 caractères.'
  if (slug.length > 60) return 'Le nom du lien ne peut pas dépasser 60 caractères.'
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return 'Utilisez uniquement des lettres, chiffres et tirets.'
  }
  if (RESERVED_SLUGS.has(slug)) {
    return 'Ce nom de lien est réservé. Choisissez-en un autre.'
  }
  return null
}

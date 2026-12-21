/**
 * Configuration économique de Qualio
 * Basé sur le modèle de partage de revenus défini dans le document de référence
 */

// Répartition des revenus : 75% aux testeurs, 25% à la plateforme
// À valider lors du pilote
export const TESTER_SHARE = 0.75

// Types de campagnes supportées
export const KINDS = {
  functional: 'Tests fonctionnels',
  ux: 'Expérience utilisateur (UX)',
  ui: 'Interface utilisateur (UI)',
  journey: 'Tests de parcours',
  prelaunch: 'Tests avant lancement',
  postupdate: 'Tests après mise à jour',
} as const

export type Kind = keyof typeof KINDS

// États d'une campagne
export const STATUS = {
  draft: 'Brouillon',
  pending: 'En vérification',
  live: 'En cours',
  paused: 'En pause',
  done: 'Terminée',
} as const

export type Status = keyof typeof STATUS

// Utilitaires de formatage
export const money = (cents: number): string => {
  return `${(cents / 100).toFixed(2).replace('.', ',')} $`
}

// Calcul de la récompense pour un testeur
export const rewardFor = (priceCents: number): number => {
  return Math.round(priceCents * TESTER_SHARE)
}

// Calcul de la commission de la plateforme
export const platformCommission = (priceCents: number): number => {
  return priceCents - rewardFor(priceCents)
}

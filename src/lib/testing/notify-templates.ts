import { renderEmail } from '@/lib/email/layout'

type Base = { origin: string; campaignName: string; campaignId: string }

/** E-mails de service de la plateforme de test : textes fixes, valeurs dynamiques toujours échappées par renderEmail. */
export function applicationAcceptedEmail({ origin, campaignName, campaignId }: Base) {
  const { html, text } = renderEmail({
    heading: `Vous êtes accepté : ${campaignName}`,
    lines: ['Le créateur a accepté votre candidature. Vous pouvez démarrer la mission et rendre votre rapport.', 'N’utilisez jamais de vraies données personnelles pendant un test.'],
    cta: { label: 'Ouvrir la mission', url: `${origin}/tester/campaigns/${campaignId}` },
  })
  return { subject: `Vous êtes accepté pour tester ${campaignName}`, html, text }
}

export function reportValidatedEmail({ origin, campaignName, campaignId, reward }: Base & { reward: string | null }) {
  const lines = ['Votre rapport a été validé : il compte pour votre progression de grade.']
  if (reward) lines.push(`Votre récompense : ${reward}`)
  const { html, text } = renderEmail({ heading: `Rapport validé : ${campaignName}`, lines, cta: { label: 'Voir ma progression', url: `${origin}/tester/profile` } })
  void campaignId
  return { subject: `Votre rapport pour ${campaignName} est validé`, html, text }
}

export function reportFlaggedEmail({ origin, campaignName, reason }: Base & { reason: string }) {
  const { html, text } = renderEmail({
    heading: `Rapport signalé : ${campaignName}`,
    lines: [`Motif indiqué : ${reason}`, 'Un rapport précis (étapes pour reproduire, attendu et obtenu) a plus de chances d’être validé la prochaine fois.'],
    cta: { label: 'Voir mes missions', url: `${origin}/tester/missions` },
  })
  return { subject: `Votre rapport pour ${campaignName} a été signalé`, html, text }
}

export function campaignApprovedEmail({ origin, campaignName, campaignId }: Base) {
  const { html, text } = renderEmail({
    heading: `Votre campagne est en ligne : ${campaignName}`,
    lines: ['La modération a approuvé votre campagne. Les testeurs peuvent maintenant candidater.', 'Vous pouvez aussi inviter vos propres testeurs avec le lien d’invitation de la campagne.'],
    cta: { label: 'Ouvrir la campagne', url: `${origin}/dashboard/campaigns/${campaignId}` },
  })
  return { subject: `${campaignName} est en ligne`, html, text }
}

export function campaignRejectedEmail({ origin, campaignName, campaignId, reason }: Base & { reason: string }) {
  const { html, text } = renderEmail({
    heading: `Campagne refusée : ${campaignName}`,
    lines: [`Motif de la modération : ${reason}`, 'Vous pouvez corriger la campagne puis la renvoyer en modération.'],
    cta: { label: 'Modifier la campagne', url: `${origin}/dashboard/campaigns/${campaignId}` },
  })
  return { subject: `${campaignName} n’a pas été approuvée`, html, text }
}

export function reportReceivedEmail({ origin, campaignName, campaignId, testerName }: Base & { testerName: string }) {
  const { html, text } = renderEmail({
    heading: `Nouveau rapport : ${campaignName}`,
    lines: [`${testerName} a rendu son rapport de test.`, 'Validez-le s’il est utile, ou signalez-le. Sans réponse sous 7 jours, il est validé automatiquement.'],
    cta: { label: 'Lire le rapport', url: `${origin}/dashboard/campaigns/${campaignId}` },
  })
  return { subject: `Nouveau rapport pour ${campaignName}`, html, text }
}

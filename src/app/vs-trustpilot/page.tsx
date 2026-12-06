import type { Metadata } from 'next'
import { Check, Minus } from 'lucide-react'
import { SiteShell } from '@/components/landing/SiteShell'
import { Eyebrow, PrimaryButton, Reveal, SecondaryButton, Section } from '@/components/landing/primitives'
import { FinalCta } from '@/components/landing/sections'
import { ACCENT, ACCENT_INK, H2, INK, LINE, MUTED, R_CARD, SIGNUP, SOFT } from '@/components/landing/tokens'

export const metadata: Metadata = {
  title: 'Alternative à Trustpilot pour PME, SaaS et e-commerce — Qualio',
  description:
    'Comparez Qualio (0 € à 19 €/mois) et Trustpilot (319 à 799 $/mois) : collecte d’avis par lien et QR code, affichage sur votre site, analyse IA des priorités et réponses prêtes à envoyer.',
  alternates: { canonical: '/vs-trustpilot' },
}

const COMPARE_ROWS = [
  ['Tarif d’entrée payant', 'À partir d’environ 319 $/mois (engagement annuel)', '19 €/mois (Pro) ou 49 €/mois (Agence), sans engagement annuel'],
  ['Plan gratuit', 'Très limité (50 invitations, 1 widget basique)', 'Gratuit à vie : 50 avis, lien + QR code, badge, mur de 3 avis, 10 réponses IA/mois'],
  ['Collecte par lien, QR code & widget', 'Oui', 'Oui, dès le plan Gratuit (avec lien lisible /avis/votre-nom)'],
  ['Badge & mur d’avis sur votre site', 'TrustBox (widgets avancés sur plans payants)', 'Badge de vraie note + mur d’avis, sans mention Qualio dès Pro (19 €)'],
  ['Analyse IA & thèmes récurrents', 'Réservée aux plans élevés (~799 $/mois)', 'Incluse dès le Gratuit : synthèse sourcée, priorités et suivi à 14 jours'],
  ['Réponses IA aux avis clients', 'Selon options / plans supérieurs', 'Incluses en 1 clic (10 / 200 / 500 réponses par mois)'],
  ['Import App Store, CSV & avis collés', 'Centré sur les avis Trustpilot', 'Oui : import App Store iOS, CSV ou copier-coller depuis Google / Trustpilot'],
  ['Page de notoriété publique indexée', 'Oui (marque grand public Trustpilot)', 'Non : conçu pour votre propre site et vos équipes'],
] as const

export default function VsTrustpilotPage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-20 text-center">
        <Reveal>
          <Eyebrow>Comparatif · Qualio vs Trustpilot</Eyebrow>
          <h1 className={`mx-auto mt-5 max-w-4xl ${H2}`}>
            Une alternative simple à Trustpilot, à 19 €/mois.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: MUTED }}>
            Trustpilot est pensé pour les grandes marques qui veulent son logo public à partir de 300+ $/mois. Qualio donne aux PME, SaaS et boutiques en ligne la collecte, l’affichage sur site et l’analyse IA dans un seul outil abordable.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryButton href={SIGNUP}>Essayer Qualio gratuitement</PrimaryButton>
            <SecondaryButton href="/#mini-audit">Tester sur vos avis en direct</SecondaryButton>
          </div>
        </Reveal>
      </section>

      <Section tone="soft">
        <Reveal className="mx-auto max-w-4xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: INK }}>
            Ce qui change concrètement
          </h2>
          <div className={`mt-10 overflow-hidden border bg-white ${R_CARD}`} style={{ borderColor: LINE }}>
            <table className="w-full border-collapse text-left text-[14px] sm:text-[15px]">
              <caption className="sr-only">Comparaison entre Trustpilot et Qualio</caption>
              <thead>
                <tr style={{ background: SOFT }}>
                  <th scope="col" className="w-[32%] px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] sm:px-6" style={{ color: MUTED }}>Critère</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: MUTED }}>Trustpilot</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: ACCENT_INK }}>Qualio</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(([label, tp, qualio]) => (
                  <tr key={label} className="border-t align-top" style={{ borderColor: LINE }}>
                    <th scope="row" className="px-4 py-4 font-medium sm:px-6" style={{ color: INK }}>{label}</th>
                    <td className="px-4 py-4" style={{ color: MUTED }}>
                      <span className="flex gap-2"><Minus size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{tp}</span>
                    </td>
                    <td className="px-4 py-4 font-medium" style={{ color: INK }}>
                      <span className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" style={{ color: ACCENT }} aria-hidden="true" />{qualio}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </Section>

      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className={`h-full border bg-white p-7 ${R_CARD}`} style={{ borderColor: LINE }}>
              <h2 className="text-xl font-semibold tracking-tight" style={{ color: INK }}>Quand choisir Trustpilot</h2>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: MUTED }}>
                Vous avez déjà un budget marketing conséquent, vous voulez absolument le badge de marque Trustpilot sur vos annonces Google Shopping, et l’engagement annuel à plusieurs milliers d’euros par an est déjà amorti.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.06}>
            <div className={`h-full border bg-white p-7 ${R_CARD}`} style={{ borderColor: '#f8c9ad' }}>
              <h2 className="text-xl font-semibold tracking-tight" style={{ color: ACCENT_INK }}>Quand choisir (ou coupler avec) Qualio</h2>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: INK }}>
                Vous voulez récolter des avis facilement, afficher votre vraie note et vos meilleurs retours sur votre site sans payer 300 $/mois, et laisser l’IA extraire chaque semaine quoi corriger en priorité — même en y collant vos avis Trustpilot ou Google existants.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      <FinalCta
        title="Passez à un outil d’avis qui vous aide aussi à corriger."
        text="Commencez gratuitement sans carte bancaire, ou testez dès maintenant sur vos avis existants."
      />
    </SiteShell>
  )
}

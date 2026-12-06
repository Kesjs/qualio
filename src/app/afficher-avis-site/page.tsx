import type { Metadata } from 'next'
import { Check } from 'lucide-react'
import { SiteShell } from '@/components/landing/SiteShell'
import { Eyebrow, PrimaryButton, Reveal, SecondaryButton, Section } from '@/components/landing/primitives'
import { FinalCta } from '@/components/landing/sections'
import { ACCENT_INK, ACCENT_SOFT, H2, INK, LINE, MUTED, R_CARD, SIGNUP } from '@/components/landing/tokens'

export const metadata: Metadata = {
  title: 'Widget avis clients pour site web : badge de note & mur d’avis — Qualio',
  description:
    'Affichez votre vraie note moyenne et vos meilleurs avis clients sur votre site en une ligne de script. Accord auteur vérifié, compatible tout site, sans mention Qualio dès 19 €/mois.',
  alternates: { canonical: '/afficher-avis-site' },
}

export default function AfficherAvisSitePage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-20 text-center">
        <Reveal>
          <Eyebrow>Preuve sociale · Widget d’affichage</Eyebrow>
          <h1 className={`mx-auto mt-5 max-w-4xl ${H2}`}>
            Affichez vos meilleurs avis et votre vraie note sur votre site.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: MUTED }}>
            En une ligne de code, rassurez vos visiteurs avec un badge de note moyenne fiable et un mur d’avis sélectionnés. Chaque avis affiché dispose de l’accord explicite de son auteur.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryButton href={SIGNUP}>Créer mon widget gratuitement</PrimaryButton>
            <SecondaryButton href="/pricing">Voir les tarifs</SecondaryButton>
          </div>
        </Reveal>
      </section>

      <Section tone="soft">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            [
              '1. Récoltez avec accord',
              'Via votre lien /avis/votre-nom, QR code ou widget, les clients qui donnent 4 ou 5 ★ peuvent autoriser l’affichage public en un clic.',
            ],
            [
              '2. Validez depuis votre espace',
              'Dans votre boîte de réception Qualio, vous choisissez les avis à mettre en avant sur votre site. Aucun avis privé n’est jamais publié.',
            ],
            [
              '3. Collez une ligne sur votre site',
              'Le script léger s’intègre sur n’importe quel site (Shopify, WordPress, Webflow, Next.js…) sans casser votre mise en page.',
            ],
          ].map(([title, body]) => (
            <Reveal key={title}>
              <div className={`h-full border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
                <h2 className="text-lg font-semibold tracking-tight" style={{ color: INK }}>{title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed" style={{ color: MUTED }}>{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section>
        <Reveal className="mx-auto max-w-3xl">
          <div className={`border bg-white p-7 sm:p-9 ${R_CARD}`} style={{ borderColor: LINE }}>
            <span className="inline-block rounded-md px-2.5 py-1 text-xs font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT_INK }}>
              Transparence &amp; confiance
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight" style={{ color: INK }}>
              Un affichage honnête, pensé pour convertir durablement.
            </h2>
            <ul className="mt-5 space-y-3 text-sm" style={{ color: MUTED }}>
              {[
                'Le badge calcule toujours la vraie moyenne sur l’ensemble de vos avis notés.',
                'Les e-mails des clients ne sont jamais exposés publiquement.',
                '3 avis affichés sur le plan Gratuit ; jusqu’à 12 avis et sans mention Qualio dès le plan Pro (19 €/mois).',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0" style={{ color: ACCENT_INK }} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Section>

      <FinalCta
        title="Transformez vos retours positifs en nouveaux clients."
        text="Lancez votre lien de collecte et votre widget d’affichage gratuitement en moins de 5 minutes."
      />
    </SiteShell>
  )
}

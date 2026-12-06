import type { Metadata } from 'next'
import { SiteShell } from '@/components/landing/SiteShell'
import { Eyebrow, PrimaryButton, Reveal, SecondaryButton, Section } from '@/components/landing/primitives'
import { FinalCta } from '@/components/landing/sections'
import { ACCENT_INK, H2, INK, LINE, MUTED, R_CARD, SIGNUP } from '@/components/landing/tokens'

export const metadata: Metadata = {
  title: 'Analyser vos avis App Store, Google et CSV avec l’IA — Qualio',
  description:
    'Importez vos avis App Store iOS, Google, Trustpilot ou fichiers CSV. L’IA classe chaque retour par thème, extrait la priorité n° 1 avec les citations exactes et rédige vos réponses.',
  alternates: { canonical: '/analyser-avis-app-store' },
}

export default function AnalyserAvisAppStorePage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-20 text-center">
        <Reveal>
          <Eyebrow>Analyse IA · App Store, Google &amp; CSV</Eyebrow>
          <h1 className={`mx-auto mt-5 max-w-4xl ${H2}`}>
            Analysez vos avis App Store, Google et CSV sans tout relire.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: MUTED }}>
            Recherchez une application iOS ou importez vos avis existants : Qualio identifie les frictions récurrentes, cite les verbatims exacts à l’appui, prépare vos réponses IA et mesure l’impact après vos corrections.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryButton href="/#mini-audit">Tester gratuitement sans compte</PrimaryButton>
            <SecondaryButton href={SIGNUP}>Créer mon espace</SecondaryButton>
          </div>
        </Reveal>
      </section>

      <Section tone="soft">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            [
              'App Store iOS en 1 clic',
              'Tapez le nom de votre application ou collez son lien apps.apple.com pour importer ses avis récents sans doublons.',
            ],
            [
              'Google, Trustpilot & CSV',
              'Collez vos avis existants ou importez un export CSV de votre support : chaque avis garde sa note et son contexte.',
            ],
            [
              'Priorités sourcées & suivi',
              'Chaque recommandation IA cite les vrais avis qui la justifient, vous aide à répondre et mesure l’évolution 14 jours après décision.',
            ],
          ].map(([title, body], idx) => (
            <Reveal key={title} delay={idx * 0.05}>
              <div className={`h-full border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
                <span className="font-mono text-xs font-semibold" style={{ color: ACCENT_INK }}>0{idx + 1}</span>
                <h2 className="mt-3 text-lg font-semibold tracking-tight" style={{ color: INK }}>{title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed" style={{ color: MUTED }}>{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <FinalCta
        title="Découvrez ce que vos avis essaient de vous dire."
        text="Testez sur une app App Store ou vos propres avis collés, puis gardez le rythme chaque semaine."
      />
    </SiteShell>
  )
}

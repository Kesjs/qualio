import type { Metadata } from 'next'
import { SiteShell } from '@/components/landing/SiteShell'
import { Eyebrow, PrimaryButton, Reveal, SecondaryButton, Section, UnderlineWord } from '@/components/landing/primitives'
import { ACCENT, ACCENT_INK, H2, INK, LINE, MUTED, R_CARD } from '@/components/landing/tokens'
import { TESTER_STEPS } from '@/components/landing/content'
import { GRADES, GRADE_LABELS, GRADE_PERKS, GRADE_RULES } from '@/lib/testing/grades'

export const metadata: Metadata = {
  title: 'Devenir testeur — Qualio : testez des SaaS avant leur lancement',
  description: 'Testez gratuitement des applications web avant leur lancement, rendez des rapports précis, montez en grade et récoltez les récompenses offertes par les créateurs.',
  alternates: { canonical: '/testeurs' },
}

const SIGNUP_TESTER = '/login?redirectTo=%2Ftester'

const CRITERIA: Record<(typeof GRADES)[number], string> = {
  explorer: 'Dès l’inscription',
  confirmed: `${GRADE_RULES.confirmed.validated} rapports validés sur ${GRADE_RULES.confirmed.categories} types d’applications`,
  specialist: `${GRADE_RULES.specialist.validated} rapports validés, ${Math.round(GRADE_RULES.specialist.reliability * 100)} % de fiabilité, ${GRADE_RULES.specialist.categoryDepth} dans une même catégorie`,
  elite: `${GRADE_RULES.elite.validated} rapports validés, ${Math.round(GRADE_RULES.elite.reliability * 100)} % de fiabilité, ${GRADE_RULES.elite.maxFlagged} signalés au plus`,
}

const TESTER_FAQ = [
  ['Combien de temps dure une mission ?', 'Comptez environ 15 minutes : quelques tâches à essayer sur le produit, puis un court rapport à remplir.'],
  ['Suis-je payé ?', 'Pas encore. Les missions rémunérées ne sont pas ouvertes. Aujourd’hui, les créateurs peuvent offrir une récompense pour les rapports validés (essai, abonnement, code promo), indiquée sur chaque campagne.'],
  ['Qu’est-ce qu’un bon rapport ?', 'Précis : ce que vous avez essayé, ce qui s’est passé, ce que vous attendiez et comment reproduire le problème. Un rapport validé fait progresser votre grade, un rapport bâclé peut être signalé.'],
  ['Mes données sont-elles protégées ?', 'Le créateur ne voit votre nom et votre e-mail que si vous choisissez d’être recontacté à la fin de la mission. N’utilisez jamais de vraies données personnelles ou sensibles pendant un test.'],
  ['Dois-je acheter les produits que je teste ?', 'Non, jamais. À la fin d’un test, vous pouvez demander un essai gratuit, une démonstration, des informations, ou ne pas être recontacté.'],
] as const

export default function TestersPage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-4xl px-5 pb-10 pt-20 text-center">
        <Reveal>
          <Eyebrow>Espace testeur · gratuit</Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl text-[clamp(2.1rem,4.8vw,3.6rem)] font-semibold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]" style={{ color: INK }}>
            Testez des SaaS <span style={{ color: '#c2410c' }}>avant tout le monde</span>.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: MUTED }}>
            Essayez des applications web avant leur lancement, aidez leurs créateurs à les améliorer, montez en grade et récoltez les récompenses qu’ils offrent. Environ 15 minutes par mission.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryButton href={SIGNUP_TESTER}>Créer mon profil testeur</PrimaryButton>
            <SecondaryButton href="/tester">J’ai déjà un compte</SecondaryButton>
          </div>
        </Reveal>
      </section>

      <Section id="comment" tone="soft">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className={H2}>Comment ça se passe, <UnderlineWord>concrètement</UnderlineWord>.</h2>
        </Reveal>
        <ol className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TESTER_STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.05} className="h-full">
              <li className={`h-full list-none border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
                <span className="text-xs font-bold" style={{ color: ACCENT }}>{step.n}</span>
                <h3 className="mt-2 text-lg font-semibold tracking-tight" style={{ color: INK }}>{step.title}</h3>
                <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>{step.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section id="grades">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className={H2}>Quatre grades, une progression.</h2>
          <p className="mt-5 text-base leading-relaxed" style={{ color: MUTED }}>Votre grade ne monte que si vos rapports sont validés. La qualité compte plus que le nombre.</p>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-2">
          {GRADES.map((grade, i) => (
            <Reveal key={grade} delay={i * 0.05} className="h-full">
              <div className={`h-full border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold tracking-tight" style={{ color: INK }}>{GRADE_LABELS[grade]}</h3>
                  <span className="text-xs font-semibold" style={{ color: ACCENT_INK }}>{CRITERIA[grade]}</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm" style={{ color: MUTED }}>
                  {GRADE_PERKS[grade].map((perk) => <li key={perk} className="flex gap-2"><span aria-hidden="true" style={{ color: ACCENT }}>•</span>{perk}</li>)}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="questions" tone="soft">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className={H2}>Questions de testeurs.</h2>
        </Reveal>
        <div className="mx-auto mt-10 max-w-3xl divide-y border-y" style={{ borderColor: LINE }}>
          {TESTER_FAQ.map(([question, answer]) => (
            <details key={question} className="group py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold" style={{ color: INK }}>
                {question}
                <span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45" style={{ color: ACCENT }}>+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: MUTED }}>{answer}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="px-5 pb-20 pt-4 text-center">
        <Reveal className="mx-auto max-w-2xl">
          <h2 className={H2}>Prêt à tester le prochain SaaS ?</h2>
          <div className="mt-8 flex justify-center"><PrimaryButton href={SIGNUP_TESTER}>Créer mon profil testeur</PrimaryButton></div>
        </Reveal>
      </section>
    </SiteShell>
  )
}

'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { ACCENT, ACCENT_INK, ACCENT_SOFT, H2, INK, LINE, MUTED, R_CARD, SOFT } from './tokens'
import { CONSENT_OPTIONS, TEST_STEPS } from './content'
import { Demo, Eyebrow, PrimaryButton, Reveal, Section, UnderlineWord } from './primitives'

const EASE_OUT = [0.16, 1, 0.3, 1] as const

/** 3 étapes : décrire, tester, corriger. */
export function TestFlowSection() {
  return (
    <Section id="comment-ca-marche" tone="soft">
      <Reveal className="mx-auto max-w-3xl text-center">
        <Eyebrow>Avant le lancement</Eyebrow>
        <h2 className={`mt-4 ${H2}`}>De la campagne au <UnderlineWord>correctif</UnderlineWord>, en trois étapes.</h2>
        <p className="mt-5 text-base leading-relaxed" style={{ color: MUTED }}>Pas de formulaire d’avis flou : des rapports précis, que vous pouvez reproduire et corriger.</p>
      </Reveal>
      <ol className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-3">
        {TEST_STEPS.map((step, i) => (
          <Reveal key={step.n} delay={i * 0.06} className="h-full">
            <li className={`h-full list-none border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
              <span className="text-xs font-bold" style={{ color: ACCENT }}>{step.n}</span>
              <h3 className="mt-2 text-lg font-semibold tracking-tight" style={{ color: INK }}>{step.title}</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>{step.text}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}

const SAMPLE_TASKS = [
  { title: 'S’inscrire', rate: 100, note: null },
  { title: 'Créer un client', rate: 80, note: 'Un testeur a hésité sur le bouton « Ajouter ».' },
  { title: 'Générer une facture', rate: 38, note: '« Le PDF téléchargé est vide. » · Pour reproduire : ouvrir une facture, cliquer sur Télécharger.' },
] as const

/** Rapport de validation : données fictives, annoncées comme telles. */
export function SampleReportSection() {
  const reduce = useReducedMotion()
  return (
    <Section id="exemple-rapport">
      <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <Reveal>
          <h2 className={H2}>Voilà ce que vous recevez.</h2>
          <p className="mt-5 text-base leading-relaxed" style={{ color: MUTED }}>Un rapport de validation lisible en deux minutes : ce qui marche, ce qui bloque, et par où commencer. Les recommandations rejoignent votre suivi « Cette semaine ».</p>
          <ul className="mt-6 space-y-2.5 text-sm" style={{ color: INK }}>
            {['Taux de réussite par tâche', 'Problèmes classés par priorité', 'Étapes pour reproduire, attendu et obtenu', 'Une alerte quand l’échantillon est trop petit'].map((item) => (
              <li key={item} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />{item}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.08} variant="focus">
          <Demo label="Rapport de validation" action={<span className="rounded-md px-2 py-1 text-[11px] font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT_INK }}>Exemple fictif</span>}>
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs" style={{ color: MUTED }}>Réussite globale · 8 rapports</p><p className="font-mono text-3xl font-bold tabular-nums" style={{ color: INK }}>72 %</p></div>
                <p className="max-w-[16rem] text-xs leading-relaxed" style={{ color: MUTED }}>Le parcours le plus fragile est « Générer une facture ».</p>
              </div>
              <div className="space-y-4">
                {SAMPLE_TASKS.map((task, i) => (
                  <div key={task.title}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium" style={{ color: INK }}>{task.title}</span>
                      <span className="flex items-center gap-2">
                        {task.rate < 50 && <span className="rounded px-2 py-0.5 text-[10px] font-semibold" style={{ background: '#fee2e2', color: '#991b1b' }}>Prioritaire</span>}
                        <span className="font-mono font-semibold tabular-nums" style={{ color: task.rate < 50 ? '#c2410c' : '#15803d' }}>{task.rate} %</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#eeeef0]" role="img" aria-label={`${task.rate} % de réussite`}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: task.rate < 50 ? '#c2410c' : '#15803d' }}
                        initial={reduce ? { width: `${task.rate}%` } : { width: 0 }}
                        whileInView={{ width: `${task.rate}%` }}
                        viewport={{ once: true, margin: '-60px' }}
                        transition={{ duration: 0.8, delay: 0.2 + i * 0.15, ease: EASE_OUT }}
                      />
                    </div>
                    {task.note && <p className="mt-1.5 text-xs leading-relaxed" style={{ color: MUTED }}>{task.note}</p>}
                  </div>
                ))}
              </div>
              <div className="rounded-lg border p-3" style={{ borderColor: '#f8c9ad', background: '#fffaf6' }}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: MUTED }}>Recommandation ajoutée à votre suivi</p>
                <p className="mt-1 text-sm font-semibold" style={{ color: INK }}>Corriger le parcours « Générer une facture »</p>
              </div>
            </div>
          </Demo>
        </Reveal>
      </div>
    </Section>
  )
}

/** Testeurs → premiers utilisateurs, sans rien promettre de ce qui ne l'est pas. */
export function LeadsSection() {
  return (
    <Section id="premiers-clients" tone="soft">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <Eyebrow>Vos premiers utilisateurs</Eyebrow>
          <h2 className={`mt-4 ${H2}`}>Gardez les testeurs qui <UnderlineWord>adorent</UnderlineWord> votre produit.</h2>
          <p className="mt-5 text-base leading-relaxed" style={{ color: MUTED }}>Un testeur qui a essayé votre produit pendant 15 minutes en sait plus sur lui que n’importe quel visiteur. À la fin du test, il choisit lui-même la suite. Vous ne recevez que ceux qui ont dit oui.</p>
          <p className="mt-4 text-sm leading-relaxed" style={{ color: MUTED }}>Qualio ne promet pas de clients. Il vous met en relation avec de vraies personnes, déjà familières avec votre produit, qui ont demandé à en savoir plus.</p>
        </Reveal>
        <Reveal delay={0.08} variant="focus">
          <div className={`border bg-white p-6 sm:p-7 ${R_CARD}`} style={{ borderColor: LINE }}>
            <p className="text-sm font-semibold" style={{ color: INK }}>À la fin de sa mission, le testeur choisit :</p>
            <ul className="mt-4 space-y-2.5">
              {CONSENT_OPTIONS.map((option, i) => (
                <li key={option} className="flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm" style={{ borderColor: LINE, background: i === CONSENT_OPTIONS.length - 1 ? 'transparent' : SOFT, color: i === CONSENT_OPTIONS.length - 1 ? MUTED : INK }}>
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border" style={{ borderColor: i === CONSENT_OPTIONS.length - 1 ? LINE : ACCENT }} aria-hidden="true" />
                  {option}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs" style={{ color: MUTED }}>Le créateur ne voit son nom et son e-mail que s’il choisit d’être recontacté.</p>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}

/** Deux façons d'avoir des testeurs. */
export function InviteSection() {
  const cards = [
    { title: 'Vos propres testeurs', text: 'Chaque campagne a son lien d’invitation. Envoyez-le sur WhatsApp, par e-mail ou à votre communauté : ils sont acceptés d’emblée et leurs rapports arrivent dans votre tableau de bord.' },
    { title: 'Les testeurs Qualio', text: 'Votre campagne apparaît dans le catalogue de testeurs inscrits. Vous choisissez qui accepter, et pouvez cibler un grade minimum à partir du plan Pro.' },
  ]
  return (
    <Section id="testeurs">
      <Reveal className="mx-auto max-w-3xl text-center">
        <h2 className={H2}>Amenez vos testeurs, ou utilisez les nôtres.</h2>
      </Reveal>
      <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
        {cards.map((card, i) => (
          <Reveal key={card.title} delay={i * 0.06} className="h-full">
            <div className={`h-full border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
              <h3 className="text-lg font-semibold tracking-tight" style={{ color: INK }}>{card.title}</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>{card.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

/** Transition vers la partie « après le lancement » (avis, widget, mur d'avis). */
export function AfterLaunchIntro() {
  return (
    <section className="border-t" style={{ borderColor: LINE }}>
      <Reveal className="mx-auto max-w-3xl px-5 pt-20 text-center">
        <Eyebrow>Après le lancement</Eyebrow>
        <h2 className={`mt-4 ${H2}`}>Le même outil prend le relais.</h2>
        <p className="mt-5 text-base leading-relaxed" style={{ color: MUTED }}>Une fois votre produit en ligne, collectez les avis de vos clients, affichez les meilleurs sur votre site et suivez l’effet de vos corrections.</p>
      </Reveal>
    </section>
  )
}

/** Appel aux testeurs : renvoie vers la page dédiée. */
export function TesterBand() {
  return (
    <section className="px-5 pb-20">
      <Reveal className="mx-auto max-w-6xl">
        <div className={`flex flex-col items-start justify-between gap-6 border p-8 sm:flex-row sm:items-center sm:p-10 ${R_CARD}`} style={{ borderColor: LINE, background: SOFT }}>
          <div>
            <p className="max-w-xl text-[20px] font-semibold leading-snug tracking-tight">Vous aimez découvrir de nouveaux outils ?</p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed" style={{ color: MUTED }}>Testez des SaaS avant leur lancement, rendez des rapports précis, montez en grade et récoltez les récompenses offertes par les créateurs.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <PrimaryButton href="/testeurs">Devenir testeur</PrimaryButton>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

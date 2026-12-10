'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, Check, Link2, Sparkles, UserCheck, Users } from 'lucide-react'
import { ACCENT_INK, ACCENT_SOFT, INK, LINE, MUTED, R_CARD, SOFT } from './tokens'

/*
 * Scène produit du hero (Tester → Corriger → Convertir), même mise en scène que l'ancienne :
 *  - jouée une seule fois (~2,6 s) à l'entrée à l'écran, sans boucle ;
 *  - « Réduire les animations » : état final immédiat ;
 *  - empilée verticalement sur mobile, en 3 colonnes reliées sur grand écran.
 * Toutes les données affichées sont fictives et le disent (« Exemple »).
 */

const EASE_OUT = [0.16, 1, 0.3, 1] as const

function CountRate({ active, reduce, to }: { active: boolean; reduce: boolean; to: number }) {
  const [value, setValue] = useState(reduce ? to : 0)
  useEffect(() => {
    if (!active) return
    if (reduce) { setValue(to); return }
    const controls = animate(0, to, { duration: 0.8, delay: 1.0, ease: EASE_OUT, onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [active, reduce, to])
  return <span className="font-mono text-sm font-bold tabular-nums">{value} %</span>
}

function StepConnector({ delay, active, reduce }: { delay: number; active: boolean; reduce: boolean }) {
  return (
    <div className="flex items-center justify-center py-1 lg:px-1 lg:py-0" aria-hidden="true">
      <motion.span
        initial={reduce ? false : { opacity: 0, scale: 0.8 }}
        animate={active ? { opacity: 1, scale: 1 } : undefined}
        transition={{ duration: 0.35, delay, ease: EASE_OUT }}
        className="flex h-8 w-8 items-center justify-center rounded-full border bg-white shadow-sm"
        style={{ borderColor: '#f8c9ad', color: ACCENT_INK }}
      >
        <ArrowRight size={15} className="hidden lg:block" />
        <ArrowDown size={15} className="block lg:hidden" />
      </motion.span>
    </div>
  )
}

const BARS = [
  { label: 'S’inscrire', value: 100, color: '#15803d' },
  { label: 'Créer un client', value: 80, color: '#15803d' },
  { label: 'Générer une facture', value: 38, color: '#c2410c' },
] as const

export function TestHeroScene() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = Boolean(useReducedMotion())
  const inView = useInView(ref, { once: true, amount: 0.2 })
  const active = reduce || inView

  const anim = (delay: number, y = 12) => ({
    initial: reduce ? false : { opacity: 0, y },
    animate: active ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.45, delay, ease: EASE_OUT },
  })

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Aperçu du fonctionnement de Qualio avant le lancement : 1. Tester, de vrais testeurs essaient les parcours de votre SaaS et rendent des rapports précis, 2. Corriger, Qualio affiche le taux de réussite par tâche et la priorité à traiter, 3. Convertir, les testeurs qui le souhaitent deviennent vos premiers utilisateurs. Les données de l’illustration sont fictives."
      className={`overflow-hidden border bg-[#fbfbfb] p-4 sm:p-6 lg:p-7 ${R_CARD}`}
      style={{ borderColor: LINE }}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-3.5" style={{ borderColor: LINE }}>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="ml-2 text-xs font-medium" style={{ color: MUTED }}>Campagne « FactureFlow » · données fictives</span>
        </div>
        <span className="whitespace-nowrap rounded-md px-2.5 py-0.5 text-[11px] font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT_INK }}>
          Tester · Corriger · Convertir
        </span>
      </div>

      <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:gap-2">
        {/* 1. TESTER */}
        <motion.section {...anim(0.05)} className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5" style={{ borderColor: LINE }}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: MUTED }}>1. Tester</span>
              <Users size={14} style={{ color: MUTED }} aria-hidden="true" />
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>De vrais testeurs essaient vos parcours, tâche par tâche.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {['Vos testeurs (lien)', 'Testeurs Qualio', 'Par grade'].map((src) => (
                <span key={src} className="whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium" style={{ borderColor: LINE, background: SOFT, color: INK }}>{src}</span>
              ))}
            </div>
            <div className="mt-4 space-y-2.5">
              <motion.div {...anim(0.28, 10)} className="rounded-lg border p-3" style={{ borderColor: '#bbf7d0', background: '#f0fdf4' }}>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-emerald-700">S’inscrire</span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-emerald-800"><Check size={11} strokeWidth={2.5} /> Réussi</span>
                </div>
              </motion.div>
              <motion.div {...anim(0.48, 10)} className="rounded-lg border p-3" style={{ borderColor: '#f8c9ad', background: '#fffaf6' }}>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold" style={{ color: ACCENT_INK }}>Générer une facture</span>
                  <span style={{ color: MUTED }}>Impossible</span>
                </div>
                <p className="mt-1 text-xs font-medium" style={{ color: INK }}>« Le PDF téléchargé est vide. »</p>
                <p className="mt-1 text-[11px]" style={{ color: MUTED }}>Étapes pour reproduire · attendu · obtenu</p>
              </motion.div>
            </div>
          </div>
        </motion.section>

        <StepConnector delay={0.75} active={active} reduce={reduce} />

        {/* 2. CORRIGER */}
        <motion.section {...anim(0.85)} className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5" style={{ borderColor: LINE }}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: MUTED }}>2. Corriger</span>
              <span className="whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold" style={{ background: SOFT, color: MUTED }}>Rapport</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>Le taux de réussite de chaque parcours, sans lire 20 rapports.</p>
            <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border bg-white px-3 py-2 text-xs shadow-sm" style={{ borderColor: LINE, color: INK }}>
              <span style={{ color: MUTED }}>Réussite globale</span>
              <CountRate active={active} reduce={reduce} to={72} />
            </div>
            <div className="mt-3 space-y-2.5">
              {BARS.map((bar, i) => (
                <div key={bar.label}>
                  <div className="flex items-center justify-between gap-2 text-[11px]"><span className="font-medium" style={{ color: INK }}>{bar.label}</span><span className="font-mono font-semibold tabular-nums" style={{ color: bar.color }}>{bar.value} %</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eeeef0]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: bar.color }}
                      initial={reduce ? { width: `${bar.value}%` } : { width: 0 }}
                      animate={active ? { width: `${bar.value}%` } : undefined}
                      transition={{ duration: 0.7, delay: 1.0 + i * 0.15, ease: EASE_OUT }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[11px]" style={{ color: MUTED }}>Échantillon indiqué quand il est trop petit.</p>
        </motion.section>

        <StepConnector delay={1.55} active={active} reduce={reduce} />

        {/* 3. CONVERTIR */}
        <motion.section {...anim(1.65)} className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5" style={{ borderColor: '#f8c9ad' }}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: ACCENT_INK }}>
                <Sparkles size={12} aria-hidden="true" />
                3. Convertir
              </span>
              <span className="whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT_INK }}>Avec accord</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>À la fin du test, chaque testeur choisit s’il veut en savoir plus.</p>
            <div className="mt-3 space-y-2">
              {[['Awa', 'Essai gratuit'], ['Koffi', 'Démonstration']].map(([name, choice], i) => (
                <motion.div key={name} {...anim(1.95 + i * 0.2, 8)} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: LINE, background: SOFT }}>
                  <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: INK }}><UserCheck size={13} style={{ color: ACCENT_INK }} aria-hidden="true" />{name}</span>
                  <span className="whitespace-nowrap font-semibold" style={{ color: ACCENT_INK }}>{choice}</span>
                </motion.div>
              ))}
              <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: LINE }}>
                <span className="font-medium" style={{ color: MUTED }}>Mina</span>
                <span style={{ color: MUTED }}>Ne pas recontacter</span>
              </div>
            </div>
          </div>
          <motion.div {...anim(2.35, 8)} className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
            <span className="inline-flex items-center gap-1 whitespace-nowrap"><Link2 size={13} aria-hidden="true" /> Puis avis &amp; mur d’avis</span>
            <span className="whitespace-nowrap">après lancement</span>
          </motion.div>
        </motion.section>
      </div>
    </div>
  )
}

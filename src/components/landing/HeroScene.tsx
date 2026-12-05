'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, Check, QrCode, Sparkles, TrendingDown } from 'lucide-react'
import { ACCENT_INK, ACCENT_SOFT, INK, LINE, MUTED, R_CARD, SOFT } from './tokens'

/*
 * Scène produit du hero (Collecter → Afficher → Corriger avec l'IA).
 *  - Jouée une seule fois (~2,6 s) à l'entrée à l'écran, sans boucle ni audio requis.
 *  - « Réduire les animations » : état final immédiat.
 *  - Empilée verticalement sur mobile, en 3 colonnes reliées sur grand écran.
 */

const EASE_OUT = [0.16, 1, 0.3, 1] as const

function Stars({ count, color }: { count: number; color: string }) {
  return (
    <span className="inline-flex items-center tracking-[0.04em]" aria-hidden="true">
      <span style={{ color }}>{'★'.repeat(count)}</span>
      {count < 5 && <span style={{ color: '#d4d4d8' }}>{'★'.repeat(5 - count)}</span>}
    </span>
  )
}

function CountScore({ active, reduce }: { active: boolean; reduce: boolean }) {
  const [score, setScore] = useState(reduce ? 4.8 : 0)
  const [count, setCount] = useState(reduce ? 42 : 0)

  useEffect(() => {
    if (!active) return
    if (reduce) {
      setScore(4.8)
      setCount(42)
      return
    }
    const c1 = animate(0, 4.8, {
      duration: 0.75,
      delay: 0.9,
      ease: EASE_OUT,
      onUpdate: (v) => setScore(Math.round(v * 10) / 10),
    })
    const c2 = animate(0, 42, {
      duration: 0.75,
      delay: 0.9,
      ease: EASE_OUT,
      onUpdate: (v) => setCount(Math.round(v)),
    })
    return () => {
      c1.stop()
      c2.stop()
    }
  }, [active, reduce])

  return (
    <>
      <span className="font-mono font-bold tabular-nums">{score.toFixed(1).replace('.', ',')}/5</span>
      <span style={{ color: LINE }}>·</span>
      <span className="text-xs tabular-nums" style={{ color: MUTED }}>
        {count} avis
      </span>
    </>
  )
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

export function HeroScene() {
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
      aria-label="Aperçu du fonctionnement de Qualio pour site, boutique en ligne ou application : 1. Collecter vos avis (lien, QR code, widget, Google, App Store, CSV), 2. Afficher votre vraie note et vos meilleurs avis avec accord sur votre site, 3. Corriger en priorité grâce à l’IA, rédiger la réponse et suivre la baisse des plaintes."
      className={`overflow-hidden border bg-[#fbfbfb] p-4 sm:p-6 lg:p-7 ${R_CARD}`}
      style={{ borderColor: LINE }}
    >
      {/* Barre de fenêtre sobre */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-3.5" style={{ borderColor: LINE }}>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="ml-2 text-xs font-medium" style={{ color: MUTED }}>
            Pour site, boutique en ligne ou app
          </span>
        </div>
        <span
          className="whitespace-nowrap rounded-md px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ background: ACCENT_SOFT, color: ACCENT_INK }}
        >
          Collecter · Afficher · Corriger
        </span>
      </div>

      <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:gap-2">
        {/* 1. COLLECTER */}
        <motion.section
          {...anim(0.05)}
          className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5"
          style={{ borderColor: LINE }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                1. Collecter
              </span>
              <QrCode size={14} style={{ color: MUTED }} aria-hidden="true" />
            </div>

            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>
              Récoltez vos avis après une vente ou importez l’existant.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {['Lien /avis', 'QR code', 'Widget', 'Google · App Store · CSV'].map((src) => (
                <span
                  key={src}
                  className="whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium"
                  style={{ borderColor: LINE, background: SOFT, color: INK }}
                >
                  {src}
                </span>
              ))}
            </div>

            <div className="mt-4 space-y-2.5">
              <motion.div
                {...anim(0.28, 10)}
                className="rounded-lg border p-3"
                style={{ borderColor: '#bbf7d0', background: '#f0fdf4' }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <Stars count={5} color="#15803d" /> 5/5
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-emerald-800">
                    <Check size={11} strokeWidth={2.5} /> Accord site
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium" style={{ color: INK }}>
                  « Super rapide ! Mise en place en 2 min. »
                </p>
              </motion.div>

              <motion.div
                {...anim(0.48, 10)}
                className="rounded-lg border p-3"
                style={{ borderColor: '#f8c9ad', background: '#fffaf6' }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: ACCENT_INK }}>
                    <Stars count={2} color={ACCENT_INK} /> 2/5
                  </span>
                  <span style={{ color: MUTED }}>Privé</span>
                </div>
                <p className="mt-1 text-xs font-medium" style={{ color: INK }}>
                  « Où sont mes factures ? Introuvables. »
                </p>
              </motion.div>
            </div>
          </div>
        </motion.section>

        <StepConnector delay={0.75} active={active} reduce={reduce} />

        {/* 2. AFFICHER */}
        <motion.section
          {...anim(0.85)}
          className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5"
          style={{ borderColor: LINE }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                2. Afficher
              </span>
              <span className="whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold" style={{ background: SOFT, color: MUTED }}>
                Badge + Mur
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>
              Votre vraie note et vos meilleurs avis s’affichent sur votre site.
            </p>

            {/* Badge note réelle */}
            <div
              className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border bg-white px-3 py-2 text-xs shadow-sm"
              style={{ borderColor: LINE, color: INK }}
            >
              <Stars count={5} color={ACCENT_INK} />
              <CountScore active={active} reduce={reduce} />
            </div>

            {/* Carte du mur */}
            <motion.div
              {...anim(1.15, 10)}
              className="mt-3 rounded-xl border p-3.5"
              style={{ borderColor: LINE, background: '#fbfbfb' }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <Stars count={5} color={ACCENT_INK} />
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <Check size={10} strokeWidth={2.5} /> Accord vérifié
                </span>
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed" style={{ color: INK }}>
                « Super rapide ! Mise en place en 2 min. »
              </p>
              <p className="mt-2 text-[11px] font-semibold" style={{ color: MUTED }}>
                Camille R.
              </p>
            </motion.div>
          </div>

          <p className="mt-3 text-[11px]" style={{ color: MUTED }}>
            Uniquement avec l’accord de l’auteur.
          </p>
        </motion.section>

        <StepConnector delay={1.55} active={active} reduce={reduce} />

        {/* 3. CORRIGER AVEC L'IA */}
        <motion.section
          {...anim(1.65)}
          className="flex flex-col justify-between rounded-xl border bg-white p-4 sm:p-5"
          style={{ borderColor: '#f8c9ad' }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: ACCENT_INK }}>
                <Sparkles size={12} aria-hidden="true" />
                3. Corriger avec l’IA
              </span>
              <span className="whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT_INK }}>
                14 avis cités
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed" style={{ color: MUTED }}>
              L’IA classe tout, dit quoi corriger, rédige la réponse et suit l’effet.
            </p>

            <div className="mt-3 rounded-lg border p-3" style={{ borderColor: LINE, background: '#fffaf6' }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                Priorité n° 1 · Facturation
              </p>
              <p className="mt-1 text-xs font-semibold leading-snug" style={{ color: INK }}>
                Rendre les factures visibles dès le menu du compte.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-semibold">
                <span className="rounded px-2 py-0.5 text-white" style={{ background: ACCENT_INK }}>Accepter</span>
                <span className="rounded border bg-white px-2 py-0.5" style={{ borderColor: LINE, color: MUTED }}>Plus tard</span>
              </div>
            </div>

            <motion.div
              {...anim(1.95, 8)}
              className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
              style={{ borderColor: LINE, background: SOFT }}
            >
              <span className="font-medium" style={{ color: INK }}>Réponse au 2/5</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold" style={{ color: ACCENT_INK }}>
                <Check size={12} strokeWidth={2.5} /> Réponse IA prête
              </span>
            </motion.div>
          </div>

          <motion.div
            {...anim(2.2, 8)}
            className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900"
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <TrendingDown size={13} aria-hidden="true" /> −60 % de plaintes
            </span>
            <span className="whitespace-nowrap font-mono tabular-nums">★ 3,1 → 4,4</span>
          </motion.div>
        </motion.section>
      </div>
    </div>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { CATEGORY_LABELS, STAGE_LABELS, type CampaignCategory, type CampaignStage } from '@/lib/testing/constants'
import { SiteShell } from '@/components/landing/SiteShell'
import { ACCENT_INK, H2, INK, LINE, MUTED, R_CARD } from '@/components/landing/tokens'

export const metadata: Metadata = { title: 'Invitation à tester un produit', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

/** Page publique d'une invitation : montre ce qu'on teste, sans révéler l'adresse du produit (réservée après connexion). */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = /^[0-9a-f]{32}$/i.test(token)
  const client = getSupabaseAdminClient() as any
  const { data: campaign } = valid
    ? await client.from('campaigns').select('id, name, description, category, stage, status, perk_text, testers_wanted').eq('invite_token', token).maybeSingle()
    : { data: null }
  const open = Boolean(campaign && campaign.status === 'active')
  const { data: tasks } = open ? await client.from('campaign_tasks').select('id, title').eq('campaign_id', campaign.id).order('position') : { data: [] }
  const target = open ? `/tester/campaigns/${campaign.id}?invite=${token}` : '/tester'
  const signup = `/login?redirectTo=${encodeURIComponent(target)}`

  return (
    <SiteShell>
      <section className="mx-auto max-w-2xl px-5 py-16 sm:py-24">
        {!open ? (
          <div className={`border bg-white p-8 text-center ${R_CARD}`} style={{ borderColor: LINE }}>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: INK }}>Cette invitation n’est plus ouverte</h1>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: MUTED }}>Le lien est incorrect, ou la campagne est terminée ou en pause. Demandez un nouveau lien à la personne qui vous a invité.</p>
            <Link href="/testeurs" className="mt-6 inline-flex min-h-11 items-center rounded-lg border px-5 text-sm font-semibold" style={{ borderColor: LINE, color: INK }}>Découvrir l’espace testeur</Link>
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <p className="text-sm font-semibold" style={{ color: ACCENT_INK }}>Vous êtes invité à tester</p>
              <h1 className={`${H2} mt-3`} style={{ color: INK }}>{campaign.name}</h1>
              <p className="mt-4 text-base leading-relaxed" style={{ color: MUTED }}>{campaign.description}</p>
              <p className="mt-3 text-xs font-medium" style={{ color: MUTED }}>{CATEGORY_LABELS[campaign.category as CampaignCategory] ?? campaign.category} · {STAGE_LABELS[campaign.stage as CampaignStage] ?? campaign.stage}</p>
            </div>
            <div className={`border bg-white p-6 ${R_CARD}`} style={{ borderColor: LINE }}>
              <h2 className="text-lg font-semibold" style={{ color: INK }}>Ce que vous allez faire</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm" style={{ color: INK }}>
                {(tasks ?? []).map((task: { id: string; title: string }) => <li key={task.id}>{task.title}</li>)}
              </ol>
              <p className="mt-4 text-xs" style={{ color: MUTED }}>Comptez environ 15 minutes. Vous rendez ensuite un court rapport : ce qui a marché, ce qui a bloqué, comment reproduire le problème.</p>
              {campaign.perk_text && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">Récompense pour un rapport validé : {campaign.perk_text}</p>}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={signup} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#c2410c] px-6 text-sm font-semibold text-white hover:bg-[#a8370a]">Rejoindre ce test</Link>
              <Link href={`/login?redirectTo=${encodeURIComponent(target)}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border px-6 text-sm font-semibold" style={{ borderColor: LINE, color: INK }}>J’ai déjà un compte</Link>
            </div>
            <p className="text-xs" style={{ color: MUTED }}>Gratuit. Vous restez maître de vos données : le créateur ne voit votre e-mail que si vous choisissez d’être recontacté.</p>
          </div>
        )}
      </section>
    </SiteShell>
  )
}

/**
 * Page: Détail d'une Mission (Tester)
 * Affiche les informations complètes d'une campagne et les tâches associées
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Clock, Users, Zap, CheckCircle } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary, btnSecondary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function MissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer la campagne
  const { data: campaign } = await supabase
    .from('campaigns')
    .select(
      `
      *,
      creator:user_profiles(display_name),
      tasks:campaign_tasks(*),
      applications:campaign_applications(count),
      validation_reports:campaign_validation_reports(*)
    `
    )
    .eq('id', id)
    .eq('status', 'active')
    .eq('visibility', 'public')
    .single()

  if (!campaign) {
    notFound()
  }

  // Vérifier si le testeur a déjà appliqué
  const { data: existingApp } = await supabase
    .from('campaign_applications')
    .select('id, status')
    .eq('campaign_id', id)
    .eq('tester_id', user.id)
    .single()

  // Récupérer le profil du testeur
  const { data: testerProfile } = await supabase
    .from('tester_profiles')
    .select('grade, interests, categories')
    .eq('user_id', user.id)
    .single()

  const applicantsCount = campaign.applications?.[0]?.count || 0
  const spotsLeft = campaign.testers_wanted - applicantsCount
  const tasksCount = campaign.tasks?.length || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/tester/missions"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-ink-primary">{campaign.name}</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Par {campaign.creator?.display_name || 'Client'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Récompense"
          value={campaign.perk_text || '$0'}
          icon={Zap}
          description="Par testeur"
        />
        <StatsCard
          title="Places"
          value={spotsLeft}
          icon={Users}
          description={`/ ${campaign.testers_wanted}`}
        />
        <StatsCard
          title="Tâches"
          value={tasksCount}
          icon={CheckCircle}
          description="À accomplir"
        />
        <StatsCard
          title="Durée"
          value="~1h"
          icon={Clock}
          description="Estimation"
        />
        <StatsCard
          title="Votre grade"
          value={testerProfile?.grade || 'explorer'}
          icon={CheckCircle}
          description={`Min requis: ${campaign.min_grade}`}
        />
      </section>

      {/* Contenu */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Détails de la mission */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vue d'ensemble */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Vue d'ensemble</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Description
                </label>
                <p className="text-sm text-ink-primary">{campaign.description}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  URL à tester
                </label>
                <a
                  href={campaign.saas_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-brand hover:underline break-all"
                >
                  {campaign.saas_url}
                </a>
              </div>

              {campaign.demo_access && (
                <div>
                  <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                    Accès démo
                  </label>
                  <p className="text-sm text-ink-primary">{campaign.demo_access}</p>
                </div>
              )}

              {campaign.target_profile && (
                <div>
                  <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                    Profil cible
                  </label>
                  <p className="text-sm text-ink-primary">{campaign.target_profile}</p>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-ink-secondary uppercase block mb-1">
                  Catégorie
                </label>
                <span className="inline-block px-2 py-1 rounded-full bg-brand/10 text-brand text-xs font-semibold">
                  {campaign.category}
                </span>
              </div>
            </div>
          </div>

          {/* Tâches de test */}
          {campaign.tasks && campaign.tasks.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Tâches à accomplir</h2>
              <div className="space-y-3">
                {campaign.tasks.map((task, index) => (
                  <div
                    key={task.id}
                    className="p-4 rounded-lg border border-border bg-surface"
                  >
                    <div className="flex gap-3">
                      <div className="font-semibold text-brand bg-brand/10 w-8 h-8 rounded flex items-center justify-center text-sm flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-ink-primary">
                          {task.title}
                        </p>
                        {task.instructions && (
                          <p className="text-sm text-ink-secondary mt-2">
                            {task.instructions}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Récompenses et conditions */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Récompenses</h2>
            {campaign.perk_text && (
              <p className="text-sm text-ink-primary mb-3">
                {campaign.perk_text}
              </p>
            )}
            <div className="p-3 rounded-lg bg-brand/10 text-sm text-brand">
              💰 Vous gagnerez <strong>{campaign.perk_text}</strong> après validation de votre rapport
            </div>
          </div>
        </div>

        {/* Barre latérale d'action */}
        <div className="space-y-6">
          {/* Statut de candidature */}
          {existingApp ? (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Votre candidature</h2>
              <div
                className={`p-3 rounded-lg text-sm font-semibold ${
                  existingApp.status === 'accepted'
                    ? 'bg-green-100 text-green-700'
                    : existingApp.status === 'rejected'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {existingApp.status === 'accepted' && '✓ Acceptée'}
                {existingApp.status === 'applied' && '⏳ En attente'}
                {existingApp.status === 'rejected' && '✗ Refusée'}
                {existingApp.status === 'in_progress' && '🔄 En cours'}
                {existingApp.status === 'submitted' && '📤 Rapports soumis'}
              </div>

              {existingApp.status === 'accepted' && (
                <Link
                  href={`/tester/missions/${id}/submit`}
                  className={btnPrimary + ' w-full justify-center mt-4'}
                >
                  <Zap className="h-4 w-4" />
                  Soumettre votre rapport
                </Link>
              )}
            </div>
          ) : spotsLeft === 0 ? (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <div className="p-3 rounded-lg bg-gray-100 text-sm font-semibold text-gray-700 text-center">
                Cette mission est complète
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Prêt?</h2>
              <p className="text-sm text-ink-secondary mb-4">
                Cliquez sur "Candidater" pour montrer votre intérêt pour cette mission
              </p>
              <Link
                href={`/tester/missions/${id}/apply`}
                className={btnPrimary + ' w-full justify-center'}
              >
                <Zap className="h-4 w-4" />
                Candidater
              </Link>
            </div>
          )}

          {/* Infos complémentaires */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Infos</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Places restantes</label>
                <p className="text-ink-primary font-semibold">{spotsLeft} / {campaign.testers_wanted}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Grade minimum</label>
                <p className="text-ink-primary font-semibold capitalize">
                  {campaign.min_grade}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary">Créée le</label>
                <p className="text-ink-primary font-semibold">
                  {formatDate(campaign.created_at)}
                </p>
              </div>
              {campaign.published_at && (
                <div>
                  <label className="text-xs font-semibold text-ink-secondary">Publiée le</label>
                  <p className="text-ink-primary font-semibold">
                    {formatDate(campaign.published_at)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Profil créateur */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Client</h2>
            <div className="text-sm">
              <p className="font-semibold text-ink-primary">
                {campaign.creator?.display_name || 'Anonyme'}
              </p>
              <p className="text-xs text-ink-secondary mt-1">
                Campagnes publiées: 3
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

/**
 * Page: Détail d'une Campagne (Admin)
 * Page de vérification et approbation des campagnes
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

export default function AdminCampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [campaignId, setCampaignId] = useState('')
  const [campaign, setCampaign] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const router = useRouter()

  useEffect(() => {
    const initData = async () => {
      const p = await params
      setCampaignId(p.id)

      const supabase = getSupabaseBrowserClient()

      // Get campaign
      const { data: campaignData } = await supabase
        .from('campaigns')
        .select(
          `
          *,
          creator:user_profiles(display_name, email)
        `
        )
        .eq('id', p.id)
        .single()

      setCampaign(campaignData)

      // Get tasks
      const { data: tasksData } = await supabase
        .from('campaign_tasks')
        .select('*')
        .eq('campaign_id', p.id)
        .order('position', { ascending: true })

      setTasks(tasksData || [])
    }

    initData()
  }, [params])

  async function handleApprove() {
    setLoading(true)
    const supabase = getSupabaseBrowserClient()

    try {
      const { error } = await supabase
        .from('campaigns')
        .update({
          status: 'active',
          published_at: new Date(),
        })
        .eq('id', campaignId)

      if (error) {
        toast.error('Erreur lors de l\'approbation')
        return
      }

      toast.success('Campagne approuvée!')
      router.push('/admin/campaigns')
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  async function handleReject() {
    if (!rejectionReason.trim()) {
      toast.error('Veuillez indiquer la raison du rejet')
      return
    }

    setLoading(true)
    const supabase = getSupabaseBrowserClient()

    try {
      const { error } = await supabase
        .from('campaigns')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason,
        })
        .eq('id', campaignId)

      if (error) {
        toast.error('Erreur lors du rejet')
        return
      }

      toast.success('Campagne rejetée!')
      router.push('/admin/campaigns')
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  if (!campaign) return null

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-700',
    pending_review: 'bg-yellow-100 text-yellow-700',
    active: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/campaigns"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink-primary">{campaign.name}</h1>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                statusColor[campaign.status] || 'bg-gray-100'
              }`}
            >
              {campaign.status.replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Par {campaign.creator?.display_name} ({campaign.creator?.email})
          </p>
        </div>
      </div>

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Catégorie"
          value={campaign.category}
          icon={CheckCircle}
          description="Type de produit"
        />
        <StatsCard
          title="Testeurs"
          value={campaign.testers_wanted}
          icon={CheckCircle}
          description="Voulus"
        />
        <StatsCard
          title="Tâches"
          value={tasks.length}
          icon={CheckCircle}
          description="À accomplir"
        />
        <StatsCard
          title="Récompense"
          value={campaign.perk_text || '$0'}
          icon={CheckCircle}
          description="Par testeur"
        />
        <StatsCard
          title="Grade min"
          value={campaign.min_grade}
          icon={CheckCircle}
          description="Requis"
        />
      </section>

      {/* Contenu */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Détails */}
        <div className="lg:col-span-2 space-y-6">
          {/* Infos générales */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Informations</h2>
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
            </div>
          </div>

          {/* Tâches */}
          {tasks.length > 0 && (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <h2 className="text-lg font-semibold mb-4">Tâches ({tasks.length})</h2>
              <div className="space-y-3">
                {tasks.map((task, idx) => (
                  <div key={task.id} className="p-4 rounded-lg border border-border bg-surface">
                    <div className="flex gap-3">
                      <div className="font-semibold text-brand bg-brand/10 w-8 h-8 rounded flex items-center justify-center text-sm flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-ink-primary">{task.title}</p>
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

          {/* Profil créateur */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Profil du Créateur</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Nom:</span>
                <span className="font-medium text-ink-primary">{campaign.creator?.display_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Email:</span>
                <span className="font-medium text-ink-primary">{campaign.creator?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Créée le:</span>
                <span className="font-medium text-ink-primary">
                  {formatDate(campaign.created_at)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-6">
          {campaign.status === 'pending_review' ? (
            <>
              {/* Boutons d'action */}
              <div className="rounded-lg border border-green-200 bg-green-50 p-6">
                <h2 className="text-lg font-semibold mb-4 text-green-900">Approbation</h2>
                <button
                  onClick={handleApprove}
                  disabled={loading}
                  className="w-full px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4 inline mr-2" />
                  Approuver
                </button>
              </div>

              {/* Rejet */}
              <div className="rounded-lg border border-red-200 bg-red-50 p-6">
                <h2 className="text-lg font-semibold mb-4 text-red-900">Rejet</h2>
                <div className="space-y-3">
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Raison du rejet..."
                    className="w-full px-3 py-2 rounded-lg border border-red-200 bg-white text-ink-primary placeholder:text-ink-secondary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-600"
                    rows={3}
                  />
                  <button
                    onClick={handleReject}
                    disabled={loading || !rejectionReason.trim()}
                    className="w-full px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4 inline mr-2" />
                    Rejeter
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-border bg-elevated p-6">
              <div className={`text-center py-6 ${
                campaign.status === 'active' ? 'text-green-700' : 'text-red-700'
              }`}>
                {campaign.status === 'active' ? (
                  <>
                    <CheckCircle className="h-12 w-12 mx-auto mb-3" />
                    <p className="font-semibold">Approuvée</p>
                    <p className="text-sm">{formatDate(campaign.published_at)}</p>
                  </>
                ) : (
                  <>
                    <XCircle className="h-12 w-12 mx-auto mb-3" />
                    <p className="font-semibold">Rejetée</p>
                    {campaign.rejection_reason && (
                      <p className="text-sm mt-2">{campaign.rejection_reason}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Checklist */}
          <div className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Vérification</h2>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">URL valide</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Description claire</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Tâches spécifiques</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Récompense juste</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-ink-secondary">Pas de contenu problématique</span>
              </label>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

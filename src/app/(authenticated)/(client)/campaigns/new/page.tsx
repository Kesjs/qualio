/**
 * Page: Créer une Nouvelle Campagne
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PageHeader } from '@/components/shell'
import { CampaignForm } from '@/components/dashboard'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function NewCampaignPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    const supabase = getSupabaseBrowserClient()

    try {
      // Récupérer l'utilisateur
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Non authentifié')
        return
      }

      // Collecter les données du formulaire
      const title = formData.get('title') as string
      const kind = formData.get('kind') as string
      const objective = formData.get('objective') as string
      const tasks = (formData.get('tasks') as string).split('\n').filter(Boolean)
      const price = Math.round(Number(formData.get('price')) * 100)
      const slots = Number(formData.get('slots'))
      const budgetTotal = formData.get('budget_total')
        ? Math.round(Number(formData.get('budget_total')) * 100)
        : 0
      const budgetDaily = formData.get('budget_daily')
        ? Math.round(Number(formData.get('budget_daily')) * 100)
        : 0
      const intent = formData.get('intent')

      // 1. Créer la campagne
      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
          user_id: user.id,
          title,
          kind,
          objective,
          price_per_test: price,
          testers_needed: slots,
          budget_total: budgetTotal,
          budget_daily: budgetDaily,
          status: intent === 'draft' ? 'draft' : 'pending',
        })
        .select()
        .single()

      if (campaignError) {
        toast.error('Erreur lors de la création de la campagne')
        return
      }

      // 2. Créer les tâches
      if (campaign && tasks.length > 0) {
        const tasksData = tasks.map((description, index) => ({
          campaign_id: campaign.id,
          task_order: index + 1,
          description,
          is_required: true,
        }))

        await supabase.from('campaign_tasks').insert(tasksData)
      }

      toast.success(
        intent === 'draft'
          ? 'Campagne enregistrée comme brouillon'
          : 'Campagne envoyée pour vérification'
      )

      // Rediriger
      router.push(`/client/campaigns/${campaign.id}`)
      router.refresh()
    } catch (error) {
      toast.error('Une erreur est survenue')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Créer une Nouvelle Campagne" description="Configurez votre campagne de test" />

      <CampaignForm products={[]} onSubmit={handleSubmit} isLoading={loading} />
    </div>
  )
}

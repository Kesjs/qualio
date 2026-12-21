/**
 * Page: Candidater à une Mission (Tester)
 * Formulaire de candidature pour une campagne
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function ApplyPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [campaignId, setCampaignId] = useState('')
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [motivation, setMotivation] = useState('')

  // Load campaign ID from params
  React.useEffect(() => {
    params.then((p) => setCampaignId(p.id))
  }, [params])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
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

      // Créer la candidature
      const { error } = await supabase
        .from('campaign_applications')
        .insert({
          campaign_id: campaignId,
          tester_id: user.id,
          motivation: motivation.trim(),
          status: 'applied',
        })

      if (error) {
        if (error.code === '23505') {
          toast.error('Vous avez déjà candidaté à cette mission')
        } else {
          toast.error('Erreur lors de la candidature')
        }
        return
      }

      toast.success('Candidature envoyée!')
      router.push(`/tester/missions/${campaignId}`)
    } catch (error) {
      toast.error('Une erreur est survenue')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (!campaignId) return null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href={`/tester/missions/${campaignId}`}
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Candidater</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Dites-nous pourquoi vous êtes intéressé par cette mission
          </p>
        </div>
      </div>

      {/* Formulaire */}
      <div className="max-w-2xl rounded-lg border border-border bg-elevated p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Motivation */}
          <div>
            <label className="text-sm font-semibold text-ink-primary block mb-2">
              Votre motivation (optionnel)
            </label>
            <textarea
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="Dites-nous pourquoi vous êtes intéressé par cette mission. Par exemple: vos expériences pertinentes, vos compétences spécifiques, etc."
              className="w-full px-4 py-3 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary resize-none focus:outline-none focus:ring-2 focus:ring-brand"
              rows={6}
            />
            <p className="text-xs text-ink-secondary mt-2">
              {motivation.length} / 500 caractères
            </p>
          </div>

          {/* Infos */}
          <div className="p-4 rounded-lg bg-brand/10 text-sm text-brand">
            <p className="font-semibold mb-2">ℹ️ Comment ça marche?</p>
            <ul className="space-y-1 text-xs">
              <li>✓ Vous postulez à la mission</li>
              <li>✓ Le client examine votre profil</li>
              <li>✓ Si accepté, vous avez 48h pour compléter les tâches</li>
              <li>✓ Vous soumettez votre rapport</li>
              <li>✓ Le client valide et vous êtes payé</li>
            </ul>
          </div>

          {/* Conditions */}
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="terms"
              required
              className="mt-1 w-4 h-4 rounded border-border cursor-pointer"
            />
            <label htmlFor="terms" className="text-xs text-ink-secondary">
              J'ai compris que je dois compléter les tâches dans les 48 heures et soumettre
              un rapport honnête et détaillé. Je comprends que les rapports de faible
              qualité peuvent être rejetés.
            </label>
          </div>

          {/* Boutons */}
          <div className="flex gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 rounded-lg border border-border bg-surface text-ink-primary font-medium hover:bg-elevated"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 rounded-lg bg-brand text-white font-medium hover:bg-brand/90 disabled:opacity-50"
            >
              {loading ? 'Candidature en cours...' : 'Candidater'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

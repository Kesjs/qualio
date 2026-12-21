/**
 * Page: Soumettre un Rapport (Tester)
 * Formulaire de soumission de rapport après accomplissement des tâches
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface TaskResult {
  taskId: string
  result: 'success' | 'difficult' | 'impossible'
  difficulty?: number
  issues?: string
  repro?: string
  expected?: string
  actual?: string
  suggestion?: string
}

export default function SubmitPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [campaignId, setCampaignId] = useState('')
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  // Form data
  const [browser, setBrowser] = useState('')
  const [device, setDevice] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [liked, setLiked] = useState('')
  const [impression, setImpression] = useState('')
  const [interest, setInterest] = useState<'no_contact' | 'continue' | 'free_trial' | 'demo' | 'info'>('no_contact')
  const [consent, setConsent] = useState(false)

  // Tasks
  const [tasks, setTasks] = useState<any[]>([])
  const [taskResults, setTaskResults] = useState<TaskResult[]>([])

  // Load data
  useEffect(() => {
    const initData = async () => {
      const p = await params
      setCampaignId(p.id)

      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      // Get campaign tasks
      const { data: campaignTasks } = await supabase
        .from('campaign_tasks')
        .select('*')
        .eq('campaign_id', p.id)
        .order('position', { ascending: true })

      if (campaignTasks) {
        setTasks(campaignTasks)
        // Initialize task results
        setTaskResults(
          campaignTasks.map((t: any) => ({
            taskId: t.id,
            result: 'success',
          }))
        )
      }
    }

    initData()
  }, [params, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const supabase = getSupabaseBrowserClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Non authentifié')
        return
      }

      // Validate required fields
      if (!browser || !device || !rating) {
        toast.error('Veuillez remplir tous les champs obligatoires')
        return
      }

      // 1. Get the application ID
      const { data: app } = await supabase
        .from('campaign_applications')
        .select('id')
        .eq('campaign_id', campaignId)
        .eq('tester_id', user.id)
        .single()

      if (!app) {
        toast.error('Candidature non trouvée')
        return
      }

      // 2. Create test report
      const { data: report, error: reportError } = await supabase
        .from('test_reports')
        .insert({
          application_id: app.id,
          campaign_id: campaignId,
          tester_id: user.id,
          browser,
          device,
          overall_rating: rating,
          liked: liked.trim() || null,
          general_impression: impression.trim() || null,
          interest,
          contact_consent: consent,
          validation_status: 'pending',
        })
        .select()
        .single()

      if (reportError) {
        toast.error('Erreur lors de la création du rapport')
        return
      }

      // 3. Create task results
      if (report && taskResults.length > 0) {
        const resultsData = taskResults.map((result) => ({
          report_id: report.id,
          task_id: result.taskId,
          result: result.result,
          difficulty: result.difficulty || null,
          issues: result.issues?.trim() || null,
          repro_steps: result.repro?.trim() || null,
          expected: result.expected?.trim() || null,
          actual: result.actual?.trim() || null,
          suggestion: result.suggestion?.trim() || null,
        }))

        await supabase.from('test_report_tasks').insert(resultsData)
      }

      // 4. Update application status
      await supabase
        .from('campaign_applications')
        .update({ status: 'submitted', submitted_at: new Date() })
        .eq('id', app.id)

      toast.success('Rapport soumis avec succès!')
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
          <h1 className="text-2xl font-bold text-ink-primary">Soumettre votre Rapport</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Dites-nous comment s'est déroulée votre expérience de test
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 max-w-3xl">
        {/* Environment Info */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Votre environnement</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Navigateur *
              </label>
              <select
                value={browser}
                onChange={(e) => setBrowser(e.target.value)}
                required
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="">Sélectionner un navigateur</option>
                <option value="Chrome">Chrome</option>
                <option value="Firefox">Firefox</option>
                <option value="Safari">Safari</option>
                <option value="Edge">Edge</option>
                <option value="Other">Autre</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Appareil *
              </label>
              <select
                value={device}
                onChange={(e) => setDevice(e.target.value)}
                required
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="">Sélectionner un appareil</option>
                <option value="Windows Desktop">Windows Desktop</option>
                <option value="Mac Desktop">Mac Desktop</option>
                <option value="Linux Desktop">Linux Desktop</option>
                <option value="iPhone">iPhone</option>
                <option value="Android Phone">Android Phone</option>
                <option value="iPad">iPad</option>
                <option value="Android Tablet">Android Tablet</option>
                <option value="Other">Autre</option>
              </select>
            </div>
          </div>
        </section>

        {/* General Feedback */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Votre retour</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Note globale (sur 5) *
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`text-3xl ${rating && rating >= star ? 'text-brand' : 'text-gray-300'} hover:text-brand transition`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Ce que j'ai aimé
              </label>
              <textarea
                value={liked}
                onChange={(e) => setLiked(e.target.value)}
                placeholder="Décrivez les aspects positifs..."
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                rows={3}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Impression générale
              </label>
              <textarea
                value={impression}
                onChange={(e) => setImpression(e.target.value)}
                placeholder="Votre impression d'ensemble sur l'application..."
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                rows={4}
              />
            </div>
          </div>
        </section>

        {/* Task Results */}
        {tasks.length > 0 && (
          <section className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Résultats des tâches</h2>
            <div className="space-y-4">
              {tasks.map((task, idx) => {
                const result = taskResults[idx]
                if (!result) return null

                return (
                  <div key={task.id} className="p-4 rounded-lg border border-border bg-surface space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-ink-primary">Tâche {idx + 1}: {task.title}</p>
                        {task.instructions && (
                          <p className="text-xs text-ink-secondary mt-1">{task.instructions}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                        Résultat
                      </label>
                      <select
                        value={result.result}
                        onChange={(e) => {
                          const newResults = [...taskResults]
                          newResults[idx].result = e.target.value as any
                          setTaskResults(newResults)
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink-primary text-sm focus:outline-none focus:ring-2 focus:ring-brand"
                      >
                        <option value="success">✓ Succès</option>
                        <option value="difficult">△ Difficile</option>
                        <option value="impossible">✗ Impossible</option>
                      </select>
                    </div>

                    {result.result !== 'success' && (
                      <>
                        <div>
                          <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                            Difficultés rencontrées (1-5)
                          </label>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            value={result.difficulty || 3}
                            onChange={(e) => {
                              const newResults = [...taskResults]
                              newResults[idx].difficulty = parseInt(e.target.value)
                              setTaskResults(newResults)
                            }}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-ink-secondary mt-1">
                            <span>Facile</span>
                            <span>Très difficile</span>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                            Problèmes rencontrés
                          </label>
                          <textarea
                            value={result.issues || ''}
                            onChange={(e) => {
                              const newResults = [...taskResults]
                              newResults[idx].issues = e.target.value
                              setTaskResults(newResults)
                            }}
                            placeholder="Décrivez les problèmes..."
                            className="w-full px-3 py-2 rounded-lg border border-border bg-elevated text-ink-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                            rows={2}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                              Résultat attendu
                            </label>
                            <textarea
                              value={result.expected || ''}
                              onChange={(e) => {
                                const newResults = [...taskResults]
                                newResults[idx].expected = e.target.value
                                setTaskResults(newResults)
                              }}
                              placeholder="..."
                              className="w-full px-3 py-2 rounded-lg border border-border bg-elevated text-ink-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                              Résultat réel
                            </label>
                            <textarea
                              value={result.actual || ''}
                              onChange={(e) => {
                                const newResults = [...taskResults]
                                newResults[idx].actual = e.target.value
                                setTaskResults(newResults)
                              }}
                              placeholder="..."
                              className="w-full px-3 py-2 rounded-lg border border-border bg-elevated text-ink-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                              rows={2}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-semibold text-ink-secondary uppercase block mb-2">
                            Suggestion
                          </label>
                          <textarea
                            value={result.suggestion || ''}
                            onChange={(e) => {
                              const newResults = [...taskResults]
                              newResults[idx].suggestion = e.target.value
                              setTaskResults(newResults)
                            }}
                            placeholder="Quelle serait une meilleure approche?"
                            className="w-full px-3 py-2 rounded-lg border border-border bg-elevated text-ink-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand"
                            rows={2}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Contact & Consent */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Contact</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Êtes-vous intéressé pour être recontacté?
              </label>
              <select
                value={interest}
                onChange={(e) => setInterest(e.target.value as any)}
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="no_contact">Non, pas d'intérêt pour un contact</option>
                <option value="continue">Continuer à utiliser</option>
                <option value="free_trial">Essai gratuit</option>
                <option value="demo">Demo personnalisée</option>
                <option value="info">Plus d'informations</option>
              </select>
            </div>

            {interest !== 'no_contact' && (
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="consent"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-border cursor-pointer"
                />
                <label htmlFor="consent" className="text-sm text-ink-secondary">
                  Je donne mon consentement pour être recontacté par le client au sujet de sa
                  solution (email, appel, etc.)
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Submit Button */}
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
            {loading ? 'Soumission en cours...' : 'Soumettre mon rapport'}
          </button>
        </div>
      </form>
    </div>
  )
}

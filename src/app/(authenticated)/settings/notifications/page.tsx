/**
 * Page: Préférences de Notifications
 * Permet aux utilisateurs de gérer leurs préférences de notifications
 */

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Bell, Mail, MessageSquare } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function NotificationsSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [preferences, setPreferences] = useState<any>(null)

  // Load preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await fetch('/api/notifications/preferences')
        if (!response.ok) throw new Error('Failed to load preferences')
        const data = await response.json()
        setPreferences(data)
      } catch (error) {
        toast.error('Erreur lors du chargement des préférences')
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    loadPreferences()
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      })

      if (!response.ok) throw new Error('Failed to save preferences')

      toast.success('Préférences sauvegardées!')
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde')
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Chargement...</div>
  }

  if (!preferences) {
    return <div className="text-center py-12">Erreur lors du chargement</div>
  }

  const togglePreference = (key: string) => {
    setPreferences({
      ...preferences,
      [key]: !preferences[key],
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/client/dashboard"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Notifications</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Contrôlez les notifications que vous recevez
          </p>
        </div>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Email Notifications */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <div className="flex items-center gap-3 mb-4">
            <Mail className="h-5 w-5 text-brand" />
            <h2 className="text-lg font-semibold">Notifications par Email</h2>
          </div>

          <div className="space-y-3">
            {/* Campaign Created */}
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.email_campaign_created}
                onChange={() => togglePreference('email_campaign_created')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Campagne créée</p>
                <p className="text-xs text-ink-secondary">
                  Reçois une notification quand une nouvelle campagne est publiée
                </p>
              </div>
            </label>

            {/* Application Accepted */}
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.email_application_accepted}
                onChange={() => togglePreference('email_application_accepted')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Candidature acceptée</p>
                <p className="text-xs text-ink-secondary">
                  Notification quand ta candidature a été acceptée
                </p>
              </div>
            </label>

            {/* Report Validated */}
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.email_report_validated}
                onChange={() => togglePreference('email_report_validated')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Rapport validé</p>
                <p className="text-xs text-ink-secondary">
                  Notification quand ton rapport a été validé et tu as reçu ta récompense
                </p>
              </div>
            </label>

            {/* Payout Completed */}
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.email_payout_completed}
                onChange={() => togglePreference('email_payout_completed')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Retrait effectué</p>
                <p className="text-xs text-ink-secondary">
                  Notification quand ton retrait a été traité
                </p>
              </div>
            </label>

            {/* Weekly Digest */}
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.email_weekly_digest}
                onChange={() => togglePreference('email_weekly_digest')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Résumé hebdomadaire</p>
                <p className="text-xs text-ink-secondary">
                  Reçois un résumé de ton activité chaque semaine
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Push Notifications */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="h-5 w-5 text-brand" />
            <h2 className="text-lg font-semibold">Notifications Push</h2>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.push_enabled}
                onChange={() => togglePreference('push_enabled')}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Activer les notifications push</p>
                <p className="text-xs text-ink-secondary">
                  Reçois des notifications instantanées sur ton appareil
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* SMS Notifications */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <div className="flex items-center gap-3 mb-4">
            <MessageSquare className="h-5 w-5 text-brand" />
            <h2 className="text-lg font-semibold">Notifications SMS</h2>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface">
              <input
                type="checkbox"
                checked={preferences.sms_enabled}
                onChange={() => togglePreference('sms_enabled')}
                disabled
                className="w-4 h-4 rounded opacity-50"
              />
              <div className="flex-1">
                <p className="font-medium text-ink-primary">Activer les SMS</p>
                <p className="text-xs text-ink-secondary">
                  Bientôt disponible
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Notification Center */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Centre de notifications</h2>
          <p className="text-sm text-ink-secondary mb-4">
            Accédez à votre centre de notifications pour voir tous vos messages
          </p>
          <Link
            href="/notifications"
            className="inline-flex px-4 py-2 rounded-lg bg-brand text-white font-medium hover:bg-brand/90"
          >
            Ouvrir le centre
          </Link>
        </section>

        {/* Save Button */}
        <div className="flex gap-3 pt-4 border-t border-border">
          <button
            onClick={() => window.history.back()}
            className="px-6 py-2 rounded-lg border border-border bg-surface text-ink-primary font-medium hover:bg-elevated"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 rounded-lg bg-brand text-white font-medium hover:bg-brand/90 disabled:opacity-50"
          >
            {saving ? 'Sauvegarde en cours...' : 'Enregistrer les modifications'}
          </button>
        </div>
      </div>
    </div>
  )
}

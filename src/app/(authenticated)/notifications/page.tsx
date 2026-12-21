/**
 * Page: Centre de Notifications
 * Display all notifications for the user
 */

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, Archive, Trash2, AlertCircle, CheckCircle, Flag } from 'lucide-react'
import { Empty } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  link?: string
  read_at?: string
  created_at: string
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [deleting, setDeleting] = useState<string | null>(null)

  // Load notifications on mount
  useEffect(() => {
    loadNotifications()
  }, [filter])

  async function loadNotifications() {
    setLoading(true)
    try {
      const response = await fetch(
        `/api/notifications?unreadOnly=${filter === 'unread'}&limit=100`
      )
      if (!response.ok) throw new Error('Failed to load notifications')
      const data = await response.json()
      setNotifications(data.notifications || [])
    } catch (error) {
      toast.error('Erreur lors du chargement')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  async function markAsRead(id: string) {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
      })
      if (!response.ok) throw new Error('Failed to mark as read')

      setNotifications((notifs) =>
        notifs.map((n) =>
          n.id === id ? { ...n, read_at: new Date().toISOString() } : n
        )
      )
    } catch (error) {
      console.error(error)
    }
  }

  async function deleteNotification(id: string) {
    setDeleting(id)
    try {
      // Note: This would need a DELETE endpoint
      // For now, we'll just remove from UI
      setNotifications((notifs) => notifs.filter((n) => n.id !== id))
      toast.success('Supprimée')
    } catch (error) {
      toast.error('Erreur lors de la suppression')
    } finally {
      setDeleting(null)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'campaign_approved':
      case 'report_validated':
      case 'application_accepted':
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case 'campaign_rejected':
      case 'report_flagged':
      case 'application_rejected':
        return <Flag className="h-5 w-5 text-red-600" />
      default:
        return <AlertCircle className="h-5 w-5 text-blue-600" />
    }
  }

  const unreadCount = notifications.filter((n) => !n.read_at).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Centre de Notifications</h1>
          <p className="text-sm text-ink-secondary mt-1">
            {unreadCount} notification{unreadCount !== 1 ? 's' : ''} non lue{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/settings/notifications"
          className="inline-flex px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary font-medium hover:bg-elevated"
        >
          <Bell className="h-4 w-4 mr-2" />
          Préférences
        </Link>
      </div>

      {/* Filters */}
      <section className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            filter === 'all'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Toutes ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            filter === 'unread'
              ? 'bg-brand text-white'
              : 'border border-border bg-surface text-ink-primary hover:bg-elevated'
          }`}
        >
          Non lues ({unreadCount})
        </button>
      </section>

      {/* Notifications List */}
      {loading ? (
        <div className="text-center py-12 text-ink-secondary">Chargement...</div>
      ) : notifications.length === 0 ? (
        <Empty title="Pas de notifications">
          {filter === 'unread'
            ? 'Toutes vos notifications ont été lues'
            : 'Vous n\'avez pas de notifications pour le moment'}
        </Empty>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`rounded-lg border p-4 transition ${
                notification.read_at
                  ? 'border-border bg-elevated hover:bg-surface'
                  : 'border-brand bg-brand/5 hover:bg-brand/10'
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="pt-1 flex-shrink-0">
                  {getIcon(notification.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-1">
                    <h3
                      className={`font-semibold ${
                        notification.read_at
                          ? 'text-ink-secondary'
                          : 'text-ink-primary'
                      }`}
                    >
                      {notification.title}
                    </h3>
                    <span className="text-xs text-ink-secondary ml-2 flex-shrink-0">
                      {formatDate(notification.created_at)}
                    </span>
                  </div>
                  <p
                    className={`text-sm ${
                      notification.read_at
                        ? 'text-ink-secondary'
                        : 'text-ink-primary'
                    }`}
                  >
                    {notification.message}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-3 mt-3">
                    {notification.link && (
                      <Link
                        href={notification.link}
                        className="text-xs text-brand hover:underline font-medium"
                      >
                        Voir plus →
                      </Link>
                    )}
                    {!notification.read_at && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-xs text-ink-secondary hover:text-ink-primary font-medium"
                      >
                        Marquer comme lue
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete Button */}
                <button
                  onClick={() => deleteNotification(notification.id)}
                  disabled={deleting === notification.id}
                  className="p-2 rounded-lg text-ink-secondary hover:text-red-600 hover:bg-red-100/20 transition flex-shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

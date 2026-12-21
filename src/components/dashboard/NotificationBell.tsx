'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Check } from 'lucide-react'

type Notification = {
  id: string
  type: 'info' | 'alert' | 'success'
  title: string
  body: string
  href?: string | null
  read_at?: string | null
  created_at: string
}

/**
 * Cloche de notifications
 * Affiche les notifications non lues et permet de les marquer comme lues
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter((n) => !n.read_at).length

  async function loadNotifications() {
    try {
      setLoading(true)
      const response = await fetch('/api/notifications')
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications ?? [])
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  // Charger les notifications au premier rendu et ensuite toutes les minutes
  useEffect(() => {
    loadNotifications()
    const interval = window.setInterval(loadNotifications, 60000)
    return () => window.clearInterval(interval)
  }, [])

  // Fermer quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function markAsRead(id?: string) {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : { all: true }),
      })

      setNotifications((current) =>
        current.map((n) =>
          id && n.id !== id ? n : { ...n, read_at: new Date().toISOString() }
        )
      )
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error)
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v)
          if (!open) loadNotifications()
        }}
        aria-expanded={open}
        aria-label={
          unreadCount > 0 ? `${unreadCount} notification${unreadCount > 1 ? 's' : ''} non lue${unreadCount > 1 ? 's' : ''}` : 'Notifications'
        }
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border-strong bg-surface text-ink-secondary transition hover:bg-elevated hover:text-ink-primary"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-96 overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAsRead()}
                className="text-xs font-semibold text-ink-secondary hover:text-ink-primary"
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-ink-secondary">
                {loading ? 'Chargement...' : 'Aucune notification'}
              </div>
            ) : (
              notifications.map((notification) => {
                const isUnread = !notification.read_at
                const content = (
                  <div className={`flex gap-3 px-4 py-3 ${isUnread ? 'bg-elevated' : ''}`}>
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        notification.type === 'alert'
                          ? 'bg-danger'
                          : notification.type === 'success'
                            ? 'bg-success'
                            : 'bg-brand'
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block text-xs text-ink-primary">{notification.title}</strong>
                      <span className="mt-1 block text-xs text-ink-secondary leading-5">
                        {notification.body}
                      </span>
                    </span>
                    {isUnread && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          markAsRead(notification.id)
                        }}
                        className="self-start rounded p-1 text-ink-muted hover:bg-elevated hover:text-ink-secondary"
                        title="Marquer comme lu"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )

                return notification.href ? (
                  <Link
                    key={notification.id}
                    href={notification.href}
                    onClick={() => {
                      if (isUnread) markAsRead(notification.id)
                      setOpen(false)
                    }}
                  >
                    {content}
                  </Link>
                ) : (
                  <div key={notification.id}>{content}</div>
                )
              })
            )}
          </div>

          {/* Footer */}
          <Link
            href="/settings/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-border px-4 py-3 text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:bg-elevated transition"
          >
            Gérer les préférences
          </Link>
        </div>
      )}
    </div>
  )
}

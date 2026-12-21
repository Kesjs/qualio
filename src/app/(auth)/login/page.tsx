'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { input, btnPrimary, btnSecondary, panel } from '@/lib/ui'
import { BRAND } from '@/lib/brand'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const supabase = getSupabaseBrowserClient()

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        setError(signInError.message)
        return
      }

      // Rediriger vers le dashboard approprié
      router.push('/client')
      router.refresh()
    } catch (err) {
      setError('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Logo */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{BRAND.name}</h1>
        <p className="text-sm text-ink-secondary mt-1">{BRAND.tagline}</p>
      </div>

      {/* Formulaire */}
      <form onSubmit={handleLogin} className="space-y-4">
        {/* Email */}
        <div>
          <label className="block text-sm font-medium mb-2">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            className={input}
            required
            disabled={loading}
          />
        </div>

        {/* Mot de passe */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium">Mot de passe</label>
            <Link href="/forgot-password" className="text-xs text-brand hover:underline">
              Mot de passe oublié?
            </Link>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={input}
            required
            disabled={loading}
          />
        </div>

        {/* Erreur */}
        {error && <div className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</div>}

        {/* Bouton */}
        <button type="submit" className={btnPrimary} disabled={loading}>
          {loading ? 'Connexion en cours...' : 'Se connecter'}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-border"></div>
        <span className="text-xs text-ink-muted">ou</span>
        <div className="flex-1 h-px bg-border"></div>
      </div>

      {/* Lien vers signup */}
      <div className="text-center space-y-3">
        <p className="text-sm text-ink-secondary">
          Vous n'avez pas de compte?{' '}
          <Link href="/register" className="font-semibold text-brand hover:underline">
            S'inscrire
          </Link>
        </p>
      </div>

      {/* Options de rôle */}
      <div className={`${panel} p-4 space-y-3`}>
        <p className="text-xs font-medium text-ink-secondary">Créer un nouveau compte?</p>
        <div className="flex gap-2">
          <Link href="/register?role=client" className={`${btnSecondary} flex-1 text-center`}>
            Je suis client
          </Link>
          <Link href="/register?role=tester" className={`${btnSecondary} flex-1 text-center`}>
            Je suis testeur
          </Link>
        </div>
      </div>
    </div>
  )
}

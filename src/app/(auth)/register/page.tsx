'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { input, btnPrimary, btnSecondary } from '@/lib/ui'
import { BRAND } from '@/lib/brand'

export default function RegisterPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialRole = (searchParams.get('role') as 'client' | 'tester') || 'tester'

  const [role, setRole] = useState<'client' | 'tester'>(initialRole)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [company, setCompany] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    // Validation
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas')
      return
    }

    if (password.length < 6) {
      setError('Le mot de passe doit faire au moins 6 caractères')
      return
    }

    setLoading(true)

    try {
      const supabase = getSupabaseBrowserClient()

      // 1. Créer l'utilisateur
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      if (!authData.user) {
        setError('Erreur lors de la création du compte')
        return
      }

      // 2. Créer le profil utilisateur
      const { error: profileError } = await supabase.from('user_profiles').insert({
        user_id: authData.user.id,
        email,
        first_name: firstName,
        last_name: lastName,
        role,
      })

      if (profileError) {
        setError(profileError.message)
        return
      }

      // 3. Si client, créer le profil entreprise
      if (role === 'client' && company) {
        await supabase.from('company_profiles').insert({
          user_id: authData.user.id,
          company_name: company,
        })
      }

      // 4. Si testeur, créer le profil testeur
      if (role === 'tester') {
        await supabase.from('tester_profiles').insert({
          user_id: authData.user.id,
        })
      }

      // Rediriger
      router.push('/login?registered=true')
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
        <p className="text-sm text-ink-secondary mt-1">Créez votre compte</p>
      </div>

      {/* Sélection du rôle */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setRole('client')}
          className={`flex-1 py-2 px-3 rounded-lg border font-medium text-sm transition ${
            role === 'client'
              ? 'bg-brand text-white border-brand'
              : 'bg-surface text-ink-primary border-border hover:border-border-strong'
          }`}
        >
          Développeur
        </button>
        <button
          type="button"
          onClick={() => setRole('tester')}
          className={`flex-1 py-2 px-3 rounded-lg border font-medium text-sm transition ${
            role === 'tester'
              ? 'bg-brand text-white border-brand'
              : 'bg-surface text-ink-primary border-border hover:border-border-strong'
          }`}
        >
          Testeur
        </button>
      </div>

      {/* Formulaire */}
      <form onSubmit={handleRegister} className="space-y-4">
        {/* Nom */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-2">Prénom</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Jean"
              className={input}
              required
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Nom</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Dupont"
              className={input}
              required
              disabled={loading}
            />
          </div>
        </div>

        {/* Entreprise (si client) */}
        {role === 'client' && (
          <div>
            <label className="block text-sm font-medium mb-2">Entreprise</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Ma Startup"
              className={input}
              disabled={loading}
            />
          </div>
        )}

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
          <label className="block text-sm font-medium mb-2">Mot de passe</label>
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

        {/* Confirmer mot de passe */}
        <div>
          <label className="block text-sm font-medium mb-2">Confirmer le mot de passe</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className={input}
            required
            disabled={loading}
          />
        </div>

        {/* Erreur */}
        {error && <div className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</div>}

        {/* Conditions d'utilisation */}
        <p className="text-xs text-ink-secondary">
          En créant un compte, vous acceptez nos{' '}
          <Link href="/legal/terms" className="text-brand hover:underline">
            conditions d'utilisation
          </Link>{' '}
          et notre{' '}
          <Link href="/legal/privacy" className="text-brand hover:underline">
            politique de confidentialité
          </Link>
        </p>

        {/* Bouton */}
        <button type="submit" className={btnPrimary} disabled={loading}>
          {loading ? 'Création en cours...' : 'Créer mon compte'}
        </button>
      </form>

      {/* Lien vers login */}
      <div className="text-center">
        <p className="text-sm text-ink-secondary">
          Vous avez déjà un compte?{' '}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AuthField, AuthShell, GoogleButton, Notice, PrimaryButton } from '../components/auth'
import { hasAuthResult, sessionFromSearch } from '../lib/auth-link'
import { supabase } from '../lib/supabase'
import { isValidEmail } from '../utils/auth'

export default function Login() {
  const { search } = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Google and the confirmation email send the browser back here with a one-time code
  useEffect(() => {
    if (hasAuthResult(search)) void sessionFromSearch(search).then(setError)
  }, [search])

  // Signing in moves to the home page by itself
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isValidEmail(email)) return setError('Enter a valid email address.')
    if (!password) return setError('Enter your password.')
    setError(null)
    setBusy(true)
    const result = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (result.error) setError(result.error.message)
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your archive.">
      {error && <Notice tone="error">{error}</Notice>}
      <form onSubmit={submit} noValidate>
        <AuthField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <AuthField label="Password" type="password" value={password} onChange={setPassword} placeholder="Your password" autoComplete="current-password" />
        <Link to="/forgot-password" className="-mt-1 mb-6 block text-right text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          Forgot password?
        </Link>
        <PrimaryButton label="Sign in" busy={busy} />
      </form>
      <GoogleButton verb="Sign in" onError={setError} />
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        New to Relic?{' '}
        <Link to="/register" className="font-bold text-indigo-600 dark:text-indigo-400">Create account</Link>
      </p>
    </AuthShell>
  )
}

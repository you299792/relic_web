import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField, AuthShell, GoogleButton, Notice, PrimaryButton } from '../components/auth'
import { supabase } from '../lib/supabase'
import { isValidEmail, MIN_PASSWORD_LENGTH } from '../utils/auth'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setInfo(null)
    if (!name.trim()) return setError('Enter your name.')
    if (!isValidEmail(email)) return setError('Enter a valid email address.')
    if (password.length < MIN_PASSWORD_LENGTH)
      return setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    if (password !== confirm) return setError('Passwords do not match.')
    setError(null)
    setBusy(true)
    const result = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // Read by the database trigger that creates the profile
        data: { display_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    setBusy(false)
    if (result.error) return setError(result.error.message)
    if (!result.data.session) setInfo(`We sent a confirmation link to ${email.trim()}. Open it, then sign in.`)
  }

  return (
    <AuthShell title="Create account" subtitle="Your archive is saved to your account and syncs with the app.">
      {error && <Notice tone="error">{error}</Notice>}
      {info && <Notice tone="info">{info}</Notice>}
      <form onSubmit={submit} noValidate>
        <AuthField label="Name" value={name} onChange={setName} placeholder="Your name" autoComplete="name" />
        <AuthField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <AuthField label="Password" type="password" value={password} onChange={setPassword} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} autoComplete="new-password" />
        <AuthField label="Confirm password" type="password" value={confirm} onChange={setConfirm} placeholder="Repeat your password" autoComplete="new-password" />
        <PrimaryButton label="Create account" busy={busy} />
      </form>
      <GoogleButton verb="Sign up" onError={setError} />
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-indigo-600 dark:text-indigo-400">Sign in</Link>
      </p>
    </AuthShell>
  )
}

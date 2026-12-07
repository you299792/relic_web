import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField, AuthShell, Notice, PrimaryButton } from '../components/auth'
import { supabase } from '../lib/supabase'
import { isValidEmail } from '../utils/auth'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setInfo(null)
    if (!isValidEmail(email)) return setError('Enter a valid email address.')
    setError(null)
    setBusy(true)
    const result = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (result.error) return setError(result.error.message)
    setInfo('If an account exists for that email, a reset link is on its way. Open it in this browser.')
  }

  return (
    <AuthShell title="Reset password" subtitle="Enter your account email and we'll send you a link to choose a new password.">
      {error && <Notice tone="error">{error}</Notice>}
      {info && <Notice tone="info">{info}</Notice>}
      <form onSubmit={submit} noValidate>
        <AuthField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <PrimaryButton label="Send reset link" busy={busy} />
      </form>
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Remembered it?{' '}
        <Link to="/login" className="font-bold text-indigo-600 dark:text-indigo-400">Back to sign in</Link>
      </p>
    </AuthShell>
  )
}

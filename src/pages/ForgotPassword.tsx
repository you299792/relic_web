import { useState, type FormEvent } from 'react'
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
    <AuthShell
      title="Reset password"
      subtitle="Enter your account email and we'll send you a link to choose a new password."
      hero={['Get back into', 'your archive']}
      other={{ question: 'Remembered it?', label: 'Sign in', to: '/login' }}
    >
      {error && <Notice tone="error">{error}</Notice>}
      {info && <Notice tone="info">{info}</Notice>}
      <form onSubmit={submit} noValidate>
        <AuthField label="Enter your email address" type="email" value={email} onChange={setEmail} placeholder="Email address" autoComplete="email" />
        <PrimaryButton label="Send reset link" busy={busy} />
      </form>
    </AuthShell>
  )
}

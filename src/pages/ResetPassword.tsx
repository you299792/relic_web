import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField, AuthShell, Notice, PasswordRequirements, PrimaryButton } from '../components/auth'
import { sessionFromSearch } from '../lib/auth-link'
import { supabase } from '../lib/supabase'
import { MIN_PASSWORD_LENGTH, validatePassword } from '../utils/auth'

export default function ResetPassword() {
  const { search } = useLocation()
  const navigate = useNavigate()
  const [link, setLink] = useState<{ ready: boolean; error: string | null }>({ ready: false, error: null })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // The form only appears for a working reset link, even when someone is already signed in
  useEffect(() => {
    void sessionFromSearch(search).then((message) => setLink({ ready: !message, error: message }))
  }, [search])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const passwordError = validatePassword(password)
    if (passwordError) return setError(passwordError)
    if (password !== confirm) return setError('Passwords do not match.')
    setError(null)
    setBusy(true)
    // `has_password` is remembered because an account made with Google doesn't otherwise show it has one
    const result = await supabase.auth.updateUser({ password, data: { has_password: true } })
    setBusy(false)
    if (result.error) return setError(result.error.message)
    navigate('/', { replace: true })
  }

  return (
    <AuthShell
      title="New password"
      subtitle="Pick a password you haven't used before."
      hero={['Get back into', 'your archive']}
      other={{ question: 'Remembered it?', label: 'Sign in', to: '/login' }}
    >
      {!link.ready && !link.error && <Notice tone="info">Checking your reset link…</Notice>}
      {link.error && (
        <>
          <Notice tone="error">{link.error}</Notice>
          <Link to="/forgot-password" className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            Send a new reset link
          </Link>
        </>
      )}
      {link.ready && (
        <>
          {error && <Notice tone="error">{error}</Notice>}
          <form onSubmit={submit} noValidate>
            <AuthField label="New password" type="password" value={password} onChange={setPassword} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} autoComplete="new-password" aria-describedby="password-requirements" />
            <PasswordRequirements password={password} />
            <AuthField label="Confirm your password" type="password" value={confirm} onChange={setConfirm} placeholder="Repeat your password" autoComplete="new-password" />
            <PrimaryButton label="Update password" busy={busy} />
          </form>
        </>
      )}
    </AuthShell>
  )
}

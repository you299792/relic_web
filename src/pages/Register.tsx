import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField, AuthShell, GoogleButton, Notice, PasswordRequirements, PrimaryButton } from '../components/auth'
import { supabase } from '../lib/supabase'
import { isValidEmail, MIN_PASSWORD_LENGTH, validatePassword } from '../utils/auth'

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
    const passwordError = validatePassword(password)
    if (passwordError) return setError(passwordError)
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
    <AuthShell
      title="Sign up"
      subtitle="Your archive is saved to your account and syncs with the app."
      hero={['Sign up for', 'your own archive']}
      other={{ question: 'Have an account?', label: 'Sign in', to: '/login' }}
    >
      {error && <Notice tone="error">{error}</Notice>}
      {info && <Notice tone="info">{info}</Notice>}
      <GoogleButton verb="Sign up" onError={setError} />
      <form onSubmit={submit} noValidate>
        <AuthField label="Enter your name" value={name} onChange={setName} placeholder="Name" autoComplete="name" />
        <AuthField label="Enter your email address" type="email" value={email} onChange={setEmail} placeholder="Email address" autoComplete="email" />
        <AuthField label="Choose a password" type="password" value={password} onChange={setPassword} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} autoComplete="new-password" aria-describedby="password-requirements" />
        <PasswordRequirements password={password} />
        <AuthField label="Confirm your password" type="password" value={confirm} onChange={setConfirm} placeholder="Repeat your password" autoComplete="new-password" />
        <PrimaryButton label="Create account" busy={busy} />
        <p className="mt-3 text-center text-xs text-slate-400">
          Read how we handle your data in our{' '}
          <Link to="/privacy" className="font-bold text-indigo-500 hover:underline">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  )
}

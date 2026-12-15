import { useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { hasPassword, MIN_PASSWORD_LENGTH, validatePassword } from '../utils/auth'
import { AuthField, Notice, PasswordRequirements, PrimaryButton } from './auth'

export default function ChangePassword({ user }: { user: User }) {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const withPassword = hasPassword(user)

  const change = async (e: FormEvent) => {
    e.preventDefault()
    setDone(null)
    if (!user.email) return setError('This account has no email address.')
    if (!current) return setError('Enter your current password.')
    const passwordError = validatePassword(password)
    if (passwordError) return setError(passwordError)
    if (password !== confirm) return setError('Passwords do not match.')
    if (password === current) return setError('Choose a password different from your current one.')
    setError(null)
    setBusy(true)
    // Signing in again proves the current password, whatever the project's settings require
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: current })
    const result = check.error
      ? check
      : await supabase.auth.updateUser({ password, current_password: current, data: { has_password: true } })
    setBusy(false)
    if (result.error) {
      const wrong = result.error.code === 'invalid_credentials'
      return setError(wrong ? 'Your current password is incorrect.' : result.error.message)
    }
    setCurrent('')
    setPassword('')
    setConfirm('')
    setDone('Password changed. Use the new one the next time you sign in.')
  }

  // An account made with Google has no current password to check, so it proves itself by email
  const sendLink = async (e: FormEvent) => {
    e.preventDefault()
    if (!user.email) return setError('This account has no email address.')
    setError(null)
    setBusy(true)
    const result = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (result.error) return setError(result.error.message)
    setDone(`We sent a link to ${user.email}. Open it in this browser to choose your password.`)
  }

  return (
    <section>
      <h2 className="mb-1 text-lg font-bold text-slate-900 dark:text-slate-100">
        {withPassword ? 'Change password' : 'Set a password'}
      </h2>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        {withPassword
          ? 'Enter your current password, then choose a new one.'
          : 'You sign in with Google. Add a password to also sign in with your email.'}
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      {done && <Notice tone="info">{done}</Notice>}
      {withPassword ? (
        <form onSubmit={change} noValidate>
          <AuthField label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" />
          <AuthField label="New password" type="password" value={password} onChange={setPassword} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} autoComplete="new-password" aria-describedby="password-requirements" />
          <PasswordRequirements password={password} />
          <AuthField label="Confirm new password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <PrimaryButton label="Change password" busy={busy} />
        </form>
      ) : (
        <form onSubmit={sendLink}>
          <PrimaryButton label="Email me a link" busy={busy} />
        </form>
      )}
    </section>
  )
}

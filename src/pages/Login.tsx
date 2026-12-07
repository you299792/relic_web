import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AuthField, AuthShell, GoogleButton, Notice, PrimaryButton } from '../components/auth'
import { hasAuthResult, sessionFromSearch } from '../lib/auth-link'
import SignInAs from '../components/SignInAs'
import { forgetAccount, rememberedAccounts, type RememberedAccount } from '../lib/accounts'
import { supabase } from '../lib/supabase'
import { isValidEmail } from '../utils/auth'

export default function Login() {
  const { search } = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [accounts, setAccounts] = useState(rememberedAccounts)

  const forget = (address: string) => {
    forgetAccount(address)
    setAccounts(rememberedAccounts())
  }

  // A Google account goes to Google; the others need only their password
  const choose = async (account: RememberedAccount) => {
    setEmail(account.email)
    setPassword('')
    setError(null)
    if (!account.google) return document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.focus()
    const result = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/login`, queryParams: { login_hint: account.email } },
    })
    if (result.error) setError(result.error.message)
  }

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
    <AuthShell
      title="Sign in"
      hero={['Sign in to', 'your Relic archive']}
      other={{ question: 'No account?', label: 'Sign up', to: '/register' }}
      below={accounts.length > 0 ? <SignInAs accounts={accounts} onChoose={choose} onForget={forget} /> : undefined}
    >
      {error && <Notice tone="error">{error}</Notice>}
      <GoogleButton verb="Sign in" onError={setError} />
      <form onSubmit={submit} noValidate>
        <AuthField label="Enter your email address" type="email" value={email} onChange={setEmail} placeholder="Email address" autoComplete="email" />
        <AuthField label="Enter your password" type="password" value={password} onChange={setPassword} placeholder="Password" autoComplete="current-password" />
        <Link to="/forgot-password" className="-mt-1 mb-6 block text-right text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          Forgot password?
        </Link>
        <PrimaryButton label="Sign in" busy={busy} />
      </form>
    </AuthShell>
  )
}

import { createContext, useContext, useId, useState, type InputHTMLAttributes, type ReactNode, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Check, Circle, Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useThemeMode } from '../hooks/useThemeMode'
import { supabase } from '../lib/supabase'
import { getPasswordRequirements, MIN_PASSWORD_LENGTH } from '../utils/auth'
import { Constellation, Shapes } from './landing/Visuals'

/** The labels and buttons look different on these pages than on the Account page. */
const InShell = createContext(false)

function ThemeButtons() {
  const [mode, setMode] = useThemeMode()

  return (
    <div className="flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-lg shadow-indigo-950/5 dark:border-slate-800 dark:bg-slate-900" role="group" aria-label="Theme">
      <button
        type="button"
        onClick={() => setMode('light')}
        aria-label="Use light mode"
        aria-pressed={mode === 'light'}
        title="Light mode"
        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
          mode === 'light'
            ? 'bg-indigo-600 text-white'
            : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
        }`}
      >
        <Sun size={16} />
      </button>
      <button
        type="button"
        onClick={() => setMode('dark')}
        aria-label="Use dark mode"
        aria-pressed={mode === 'dark'}
        title="Dark mode"
        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
          mode === 'dark'
            ? 'bg-indigo-600 text-white'
            : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
        }`}
      >
        <Moon size={16} />
      </button>
    </div>
  )
}

interface AuthShellProps {
  title: string
  subtitle?: string
  /** The line over the title; the second part is in the accent color. */
  hero: [string, string]
  /** The way to the other page, under the form. */
  other: { question: string; label: string; to: string }
  /** Shown under the form. */
  below?: ReactNode
  children: ReactNode
}

/** The front page's top half, with the form where its words were. */
export function AuthShell({ title, subtitle, hero, other, below, children }: AuthShellProps) {
  // Coming from far down the front page
  // The braces matter: newer browsers return a Promise here, which React would mistake for a cleanup
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <div className="grid min-h-screen bg-slate-50 dark:bg-slate-950 lg:grid-cols-2">
      <main className="relative flex min-w-0 flex-col px-6 pt-6 pb-12">
        {/* Only where there is room beside the form */}
        <Shapes className="text-indigo-400/40 max-xl:hidden" />
        <div className="relative flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/relic-logo.png" alt="" className="h-9 w-9 object-contain" />
            <span className="text-2xl font-extrabold tracking-tight text-indigo-950 dark:text-white">Relic</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeButtons />
            <Link
              to="/"
              className="group inline-flex items-center gap-2 rounded-full bg-white dark:bg-slate-900 py-1.5 pr-4 pl-1.5 text-sm font-bold text-indigo-700 dark:text-indigo-300 shadow-lg shadow-indigo-950/5 hover:bg-indigo-50 dark:hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white transition group-hover:-translate-x-0.5">
                <ArrowLeft size={15} />
              </span>
              <span className="hidden sm:inline">About</span>
            </Link>
          </div>
        </div>

        <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center pt-10">
          <p className="font-medium text-slate-600 dark:text-slate-300">
            {hero[0]} <span className="font-bold text-indigo-600 dark:text-indigo-400">{hero[1]}</span>
          </p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-indigo-950 dark:text-white sm:text-5xl">
            {title}
            <span className="text-indigo-500">.</span>
          </h1>
          {subtitle && <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl shadow-indigo-950/10 dark:ring-1 dark:ring-slate-800 sm:p-8">
            <InShell.Provider value={true}>{children}</InShell.Provider>
          </div>
          <p className="mt-6 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            {other.question}{' '}
            <Link to={other.to} className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
              {other.label}
            </Link>
          </p>
          {below && <div className="mt-8">{below}</div>}
        </div>
      </main>

      {/* Stays in view while a long form scrolls */}
      <aside className="sticky top-0 hidden h-screen min-h-[40rem] flex-col items-center justify-center overflow-hidden border-l border-indigo-100 bg-indigo-50 px-4 lg:flex dark:border-white/5 dark:bg-indigo-950">
        <div aria-hidden="true" className="absolute top-1/2 -left-44 h-80 w-80 rounded-full border-[44px] border-indigo-300/70 dark:border-indigo-600/60" />
        <div aria-hidden="true" className="absolute -top-40 -right-32 h-96 w-96 rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-600/30" />
        <Shapes className="text-indigo-400/25 dark:text-white/15" />
        <div className="relative w-full">
          <Constellation adaptive />
        </div>
        <p className="relative mt-6 text-center text-3xl tracking-tight text-indigo-950 dark:text-white">
          <span className="font-extrabold">Save it once.</span>{' '}
          <span className="font-light">
            Find it again<span className="text-indigo-400">.</span>
          </span>
        </p>
        <p className="relative mt-3 max-w-sm text-center text-sm leading-relaxed text-slate-600 dark:text-indigo-200">
          Links, notes and files in one archive, sorted your way and ready on your phone.
        </p>
      </aside>
    </div>
  )
}

export function PasswordRequirements({ password }: { password: string }) {
  const checks = getPasswordRequirements(password)
  const requirements = [
    { key: 'length', valid: checks.length, label: `At least ${MIN_PASSWORD_LENGTH} characters` },
    { key: 'uppercase', valid: checks.uppercase, label: 'One uppercase letter' },
    { key: 'number', valid: checks.number, label: 'One number' },
    { key: 'special', valid: checks.special, label: 'One special character' },
  ]

  return (
    <ul id="password-requirements" aria-label="Password requirements" className="-mt-2 mb-4 space-y-1 text-xs">
      {requirements.map(({ key, valid, label }) => (
        <li key={key} className={`flex items-center gap-1.5 ${valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
          {valid ? <Check size={13} aria-hidden="true" /> : <Circle size={11} aria-hidden="true" />}
          {label}
        </li>
      ))}
    </ul>
  )
}

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type'> & {
  label: string
  type?: 'text' | 'email' | 'password'
  onChange: (value: string) => void
}

export function AuthField({ label, type = 'text', onChange, ...input }: AuthFieldProps) {
  const id = useId()
  const inShell = useContext(InShell)
  const [hidden, setHidden] = useState(true)
  const secret = type === 'password'

  return (
    <div className="mb-4">
      <label htmlFor={id} className={inShell ? 'mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200' : 'mb-2 block text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400'}>
        {label}
      </label>
      <div
        className={`flex items-center gap-3 border px-4 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/20 ${
          inShell ? 'rounded-xl border-slate-300 dark:border-slate-700' : 'rounded-2xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
        }`}
      >
        <input
          {...input}
          id={id}
          type={secret && !hidden ? 'text' : type}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 bg-transparent py-3 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
        />
        {secret && (
          <button
            type="button"
            onClick={() => setHidden((h) => !h)}
            aria-label={hidden ? 'Show password' : 'Hide password'}
            className="cursor-pointer text-slate-400"
          >
            {hidden ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        )}
      </div>
    </div>
  )
}

export function PrimaryButton({ label, busy }: { label: string; busy?: boolean }) {
  const inShell = useContext(InShell)
  if (inShell)
    return (
      <button
        type="submit"
        disabled={busy}
        className="group relative flex w-full cursor-pointer items-center justify-center rounded-full bg-indigo-600 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 disabled:cursor-default disabled:bg-indigo-300 disabled:shadow-none"
      >
        {busy ? 'Please wait…' : label}
        <span aria-hidden="true" className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-indigo-600 transition group-hover:translate-x-0.5">
          <ArrowRight size={16} />
        </span>
      </button>
    )
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full cursor-pointer rounded-xl bg-indigo-600 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 disabled:cursor-default disabled:bg-indigo-300 disabled:shadow-none"
    >
      {busy ? 'Please wait…' : label}
    </button>
  )
}

export function Notice({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mb-4 rounded-2xl px-4 py-3 text-[13px] font-medium ${
        tone === 'error'
          ? 'bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400'
          : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
      }`}
    >
      {children}
    </div>
  )
}

export function GoogleButton({ verb, onError }: { verb: 'Sign in' | 'Sign up'; onError: (message: string) => void }) {
  const start = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/login` },
    })
    if (error) onError(error.message)
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void start()}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-indigo-50 dark:bg-indigo-950 py-3.5 text-[15px] font-semibold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900"
      >
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {verb} with Google
      </button>
      <p className="my-4 flex items-center gap-3 text-xs font-semibold text-slate-400 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200 dark:before:bg-slate-800 dark:after:bg-slate-800">
        or continue with email
      </p>
    </div>
  )
}

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-sm">
        <img src="/relic-logo.png" alt="Relic" className="w-16 h-16 object-contain mb-5" />
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>
        <p className="mt-1.5 mb-7 text-sm font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
        {children}
      </div>
    </main>
  )
}

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type'> & {
  label: string
  type?: 'text' | 'email' | 'password'
  onChange: (value: string) => void
}

export function AuthField({ label, type = 'text', onChange, ...input }: AuthFieldProps) {
  const id = useId()
  const [hidden, setHidden] = useState(true)
  const secret = type === 'password'

  return (
    <div className="mb-4">
      <label htmlFor={id} className="block mb-2 text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">
        {label}
      </label>
      <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 focus-within:border-indigo-600">
        <input
          {...input}
          id={id}
          type={secret && !hidden ? 'text' : type}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 bg-transparent py-3.5 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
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
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full cursor-pointer rounded-2xl bg-indigo-600 py-4 font-bold text-white hover:bg-indigo-700 disabled:cursor-default disabled:bg-indigo-300"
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
    <div className="mt-6">
      <p className="mb-4 text-center text-xs font-semibold text-slate-400">or continue with</p>
      <button
        type="button"
        onClick={() => void start()}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-3.5 text-[15px] font-semibold text-slate-700 dark:text-slate-200"
      >
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {verb} with Google
      </button>
    </div>
  )
}

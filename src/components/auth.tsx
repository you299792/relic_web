import { createContext, useContext, useId, useState, type InputHTMLAttributes, type ReactNode, useEffect } from 'react'
import { Eye, EyeOff, FileText, Folder, Link as LinkIcon, Paperclip, Smartphone, Waypoints } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const FEATURES = [
  { icon: LinkIcon, color: 'text-indigo-500 bg-indigo-500/15', text: 'Save links, notes and files' },
  { icon: Folder, color: 'text-amber-500 bg-amber-500/15', text: 'Sort with folders and tags' },
  { icon: Waypoints, color: 'text-pink-500 bg-pink-500/15', text: 'See how items connect' },
  { icon: Smartphone, color: 'text-emerald-500 bg-emerald-500/15', text: 'Same archive as the phone app' },
]

/** Saved things drifting in a small sky. Decoration only. */
function Artwork() {
  const cloud = 'absolute rounded-full bg-white/90 before:absolute before:bottom-1 before:left-3 before:h-7 before:w-7 before:rounded-full before:bg-white/90'
  const card = 'absolute rounded-2xl bg-white p-3 shadow-2xl shadow-indigo-950/40'
  return (
    <div aria-hidden="true" className="relative hidden h-64 w-64 shrink-0 xl:block">
      <div className="absolute inset-6 rounded-full bg-white/10" />
      <span className={`${cloud} top-3 left-10 h-4 w-12`} />
      <span className={`${cloud} right-1 bottom-8 h-5 w-14`} />
      <span className={`${cloud} bottom-2 left-4 h-4 w-10 opacity-70`} />
      <div className={`${card} top-10 left-2 w-32 -rotate-12`}>
        <span className="flex h-14 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
          <LinkIcon size={24} />
        </span>
        <span className="mt-2 block h-1.5 w-20 rounded-full bg-slate-400" />
        <span className="mt-1.5 block h-1.5 w-14 rounded-full bg-slate-200" />
      </div>
      <div className={`${card} top-6 right-3 w-28 rotate-12 !bg-amber-100`}>
        <FileText size={20} className="text-amber-500" />
        <span className="mt-2 block h-1.5 w-20 rounded-full bg-amber-400" />
        <span className="mt-1.5 block h-1.5 w-16 rounded-full bg-amber-300" />
        <span className="mt-1.5 block h-1.5 w-12 rounded-full bg-amber-300" />
      </div>
      <div className={`${card} right-8 bottom-8 flex w-36 -rotate-3 items-center gap-2.5`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
          <Paperclip size={18} />
        </span>
        <span>
          <span className="block h-1.5 w-16 rounded-full bg-slate-400" />
          <span className="mt-1.5 block h-1.5 w-10 rounded-full bg-slate-200" />
        </span>
      </div>
    </div>
  )
}

/** The labels and boxes look different on these pages than on the Account page. */
const InShell = createContext(false)

interface AuthShellProps {
  title: string
  subtitle?: string
  /** The large line over the colored band, and the smaller one under it. */
  hero: [string, string]
  /** The way to the other page, in the corner of the card. */
  other: { question: string; label: string; to: string }
  /** Shown under the band; a list of what Relic does when left out. */
  below?: ReactNode
  children: ReactNode
}

export function AuthShell({ title, subtitle, hero, other, below, children }: AuthShellProps) {
  // Coming from far down the front page
  // The braces matter: newer browsers return a Promise here, which React would mistake for a cleanup
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <main className="grid min-h-screen grid-cols-1 content-start bg-white dark:bg-slate-950 lg:grid-cols-[1fr_minmax(0,36rem)_minmax(0,30rem)_1fr] lg:grid-rows-[minmax(24rem,54vh)_1fr] lg:content-stretch">
      <div aria-hidden="true" className="col-start-1 row-start-1 -col-end-1 bg-indigo-600" />

      <div className="relative col-start-1 row-start-1 flex min-w-0 flex-col px-6 pt-6 pb-20 text-white lg:col-start-2 lg:pr-8 lg:pb-8">
        <Link to="/" className="flex items-center gap-2.5 self-start">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
            <img src="/relic-logo.png" alt="" className="h-7 w-7 object-contain" />
          </span>
          <span className="text-xl font-extrabold tracking-tight">Relic</span>
        </Link>
        <div className="flex flex-1 items-center justify-between gap-6 pt-8 lg:pt-0">
          <div className="max-w-72">
            <p className="text-3xl font-extrabold tracking-tight">{hero[0]}</p>
            <p className="mt-1 text-2xl font-medium">{hero[1]}</p>
            <p className="mt-5 text-sm leading-relaxed text-indigo-200 max-lg:hidden">
              Keep the links, notes and files worth coming back to, sorted your way and ready on your phone.
            </p>
          </div>
          <Artwork />
        </div>
      </div>

      <div className="relative col-start-1 row-start-2 -mt-12 self-start px-4 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center lg:px-6 lg:py-8">
        <div className="mx-auto w-full max-w-md rounded-[2rem] bg-white dark:bg-slate-900 p-7 shadow-2xl shadow-slate-900/15 dark:shadow-black/50 sm:px-9">
          <div className="flex items-start justify-between gap-4">
            <p className="text-lg font-medium text-slate-800 dark:text-slate-100">
              Welcome to <span className="font-extrabold text-indigo-600 dark:text-indigo-400">RELIC</span>
            </p>
            <p className="shrink-0 text-right text-xs text-slate-400">
              {other.question}
              <Link to={other.to} className="block text-[13px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                {other.label}
              </Link>
            </p>
          </div>
          <h1 className="mt-1 text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6">
            <InShell.Provider value={true}>{children}</InShell.Provider>
          </div>
        </div>
      </div>

      <div className="col-start-1 row-start-3 min-w-0 px-6 py-8 lg:col-start-2 lg:row-start-2">
        {below ?? (
          <ul className="grid max-w-lg gap-4 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, color, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        )}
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
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-indigo-50 dark:bg-indigo-950 py-3.5 text-[15px] font-semibold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900"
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

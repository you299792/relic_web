import { FileText, Folder, LogOut, Mail, Monitor, Moon, Sun, Tag, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import ChangePassword from '../components/ChangePassword'
import DeleteAccount from '../components/DeleteAccount'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { useLibrary } from '../data/library'
import { useThemeMode, type ThemeMode } from '../hooks/useThemeMode'
import { supabase } from '../lib/supabase'
import { displayName, hasPassword } from '../utils/auth'
import { activeCollections, isDeleted } from '../utils/trash'

const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'

function Stat({ to, icon: Icon, tint, count, label }: { to: string; icon: LucideIcon; tint: string; count: number | string; label: string }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center hover:border-indigo-500 sm:flex-row sm:gap-3.5 sm:text-left">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} />
      </span>
      <span>
        <span className="block text-2xl font-bold text-slate-900 dark:text-slate-50">{count}</span>
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </span>
    </Link>
  )
}

const THEMES: { value: ThemeMode; label: string; hint: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', hint: 'Always use light appearance', icon: Sun },
  { value: 'dark', label: 'Dark', hint: 'Always use dark appearance', icon: Moon },
  { value: 'system', label: 'System', hint: 'Follow your device setting', icon: Monitor },
]

export default function Account() {
  const { user } = useAuth()
  const { items, collections, loading } = useLibrary()
  const [theme, setTheme] = useThemeMode()
  if (!user) return null

  const name = displayName(user)
  const live = items.filter((i) => !isDeleted(i))
  const count = (value: number) => (loading ? '–' : value)
  const since = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null
  const methods = [
    hasPassword(user) && 'Email and password',
    user.identities?.some((i) => i.provider === 'google') && 'Google',
  ].filter(Boolean)

  return (
    <div className="mx-auto max-w-5xl">
      <Page title="Account" subtitle="Your profile and sign-in.">
        <section className={`${panel} mb-4 flex flex-wrap items-center gap-5 p-5 sm:p-7`} style={{ backgroundImage: 'linear-gradient(135deg, #6366f140, #ec489912 70%)' }}>
          <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-3xl font-extrabold uppercase text-white shadow-lg shadow-indigo-600/30">
            {name.charAt(0)}
          </span>
          <div className="min-w-0 flex-1 basis-48">
            <h2 className="break-words text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{name}</h2>
            {user.email && user.email !== name && (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                <Mail size={14} className="shrink-0" />
                <span className="min-w-0 break-all">{user.email}</span>
              </p>
            )}
            <p className="mt-2.5 flex flex-wrap gap-2">
              {methods.map((method) => (
                <span key={String(method)} className="rounded-full bg-white/80 dark:bg-slate-950/60 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                  {method}
                </span>
              ))}
              {since && <span className="py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Member since {since}</span>}
            </p>
          </div>
          <div>
            <button
              type="button"
              // Signs out this browser only, so the phone app stays signed in
              onClick={() => void supabase.auth.signOut({ scope: 'local' })}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 hover:border-red-500 hover:text-red-500"
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </section>

        <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
          <Stat to="/" icon={FileText} tint="bg-indigo-500/15 text-indigo-500" count={count(live.length)} label="Saved items" />
          <Stat to="/collections" icon={Folder} tint="bg-amber-500/15 text-amber-500" count={count(activeCollections(collections).length)} label="Folders" />
          <Stat to="/tags" icon={Tag} tint="bg-emerald-500/15 text-emerald-500" count={count(new Set(live.flatMap((i) => i.tags)).size)} label="Tags" />
        </div>

        <section className={`${panel} mb-4 p-6`}>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">Appearance</h2>
          <p className="mt-1 mb-4 text-sm text-slate-500 dark:text-slate-400">Choose how Relic looks on this browser.</p>
          <div role="radiogroup" aria-label="Appearance" className="grid gap-3 sm:grid-cols-3">
            {THEMES.map(({ value, label, hint, icon: Icon }) => {
              const active = theme === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(value)}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">{label}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className={`${panel} p-6`}>
            <ChangePassword user={user} />
          </div>
          <div className="rounded-3xl border border-red-500/30 bg-red-500/5 p-6">
            <DeleteAccount />
          </div>
        </div>
      </Page>
    </div>
  )
}

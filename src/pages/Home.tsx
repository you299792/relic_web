import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Home() {
  const { user } = useAuth()

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Relic</h1>
        <p className="mt-2 break-words text-slate-500 dark:text-slate-400">Signed in as {user?.email}</p>
        <button
          type="button"
          // Signs out this browser only, so the phone app stays signed in
          onClick={() => void supabase.auth.signOut({ scope: 'local' })}
          className="mt-6 cursor-pointer text-sm font-bold text-red-500"
        >
          Sign out
        </button>
      </div>
    </main>
  )
}

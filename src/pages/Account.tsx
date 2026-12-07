import ChangePassword from '../components/ChangePassword'
import DeleteAccount from '../components/DeleteAccount'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Account() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <Page title="Account" subtitle="Your Relic account.">
      <div className="max-w-md space-y-10">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6">
          <p className="break-words text-sm text-slate-600 dark:text-slate-300">Signed in as {user.email}</p>
          <button
            type="button"
            // Signs out this browser only, so the phone app stays signed in
            onClick={() => void supabase.auth.signOut({ scope: 'local' })}
            className="mt-4 cursor-pointer text-sm font-bold text-red-500"
          >
            Sign out
          </button>
        </div>
        <ChangePassword user={user} />
        <DeleteAccount />
      </div>
    </Page>
  )
}

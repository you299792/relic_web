import { useDialog } from './Dialog'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { forgetAccount } from '../lib/accounts'
import { supabase } from '../lib/supabase'
import { AuthField, Notice } from './auth'

const CONFIRM_WORD = 'DELETE'

async function requestDeletion() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' })
  if (!error) return
  console.error('Failed to delete the account:', error)
  // The reply can be lost after the account was already deleted
  const { error: userError } = await supabase.auth.getUser()
  if (userError?.code === 'user_not_found') return
  throw new Error('Your account couldn’t be deleted. Check your connection and try again.')
}

export default function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const dialog = useDialog()
  const { user } = useAuth()
  const ready = typed.trim().toUpperCase() === CONFIRM_WORD

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!ready || busy) return
    setError(null)
    setBusy(true)
    try {
      await requestDeletion()
    } catch (err) {
      setBusy(false)
      return setError(err instanceof Error ? err.message : 'Your account couldn’t be deleted.')
    }
    await dialog.notify('Account deleted', 'Your account and everything in it were deleted.')
    // Only this browser's session: the account it belonged to no longer exists
    const email = user?.email
    await supabase.auth.signOut({ scope: 'local' })
    if (email) forgetAccount(email)
  }

  return (
    <section>
      <h2 className="mb-1 text-lg font-bold text-red-500">Delete account</h2>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        Your account and everything saved in the cloud are permanently deleted. This can’t be undone.
      </p>
      {open ? (
        <form onSubmit={submit} noValidate>
          <Notice tone="error">
            A phone that is still signed in may lose its copy of your items too. To keep them on your phone, delete the
            account from the phone app instead and choose “Keep items on this phone”.
          </Notice>
          {error && <Notice tone="error">{error}</Notice>}
          <AuthField label={`Type ${CONFIRM_WORD} to confirm`} value={typed} onChange={setTyped} placeholder={CONFIRM_WORD} disabled={busy} />
          <div className="flex items-center gap-4">
            <button type="submit" disabled={!ready || busy} className="cursor-pointer rounded-2xl bg-red-500 px-6 py-3 font-bold text-white disabled:cursor-default disabled:bg-red-300">
              {busy ? 'Deleting…' : 'Delete my account'}
            </button>
            <button type="button" disabled={busy} onClick={() => setOpen(false)} className="cursor-pointer text-sm font-bold text-slate-500">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="cursor-pointer rounded-xl border border-red-500/40 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-500/10">
          Delete my account…
        </button>
      )}
    </section>
  )
}

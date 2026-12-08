import { X } from 'lucide-react'
import type { RememberedAccount } from '../lib/accounts'
import { formatSavedAt } from '../utils/date'

interface SignInAsProps {
  accounts: RememberedAccount[]
  onChoose: (account: RememberedAccount) => void
  onForget: (email: string) => void
}

/** People who have signed in on this browser. */
export default function SignInAs({ accounts, onChoose, onForget }: SignInAsProps) {
  return (
    <section>
      <h2 className="mb-4 text-center text-sm font-semibold text-slate-800 dark:text-slate-200">Sign in as</h2>
      <ul className="flex flex-wrap justify-center gap-4">
        {accounts.map((account) => {
          const active = formatSavedAt(account.lastActive).replace(/^(Just|Yesterday)/, (word) => word.toLowerCase())
          return (
            <li key={account.email} className="relative w-32">
              <button
                type="button"
                onClick={() => onChoose(account)}
                title={account.email}
                className="flex w-full cursor-pointer flex-col items-center rounded-2xl bg-white dark:bg-slate-900 px-3 py-4 shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold uppercase text-white">
                  {account.name.charAt(0)}
                </span>
                <span className="mt-3 w-full truncate text-sm font-bold text-slate-800 dark:text-slate-100">{account.name}</span>
                <span className="w-full truncate text-xs text-slate-400">{active ? `Active ${active}` : account.email}</span>
              </button>
              <button
                type="button"
                aria-label={`Forget ${account.email}`}
                title="Forget on this browser"
                onClick={() => onForget(account.email)}
                className="absolute top-2 right-2 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-500"
              >
                <X size={13} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

import type { ReactNode } from 'react'
import { Inbox, type LucideIcon } from 'lucide-react'

/** What a list shows when there is nothing in it. */
export default function Empty({ icon: Icon = Inbox, children, action }: { icon?: LucideIcon; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-500">
        <Icon size={22} />
      </span>
      <p className="max-w-sm text-sm font-medium text-slate-500 dark:text-slate-400">{children}</p>
      {action}
    </div>
  )
}

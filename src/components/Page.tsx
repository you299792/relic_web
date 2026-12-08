import type { ReactNode } from 'react'

export default function Page({ title, subtitle, action, children }: { title: string; subtitle: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>
        {/* Pulled up a little, so a button sits level with the title */}
        {action && <div className="-mt-1 shrink-0">{action}</div>}
      </div>
      <p className="mt-1.5 mb-8 text-sm font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
      {children ?? (
        <p className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-400">
          Coming soon.
        </p>
      )}
    </>
  )
}

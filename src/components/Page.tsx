import type { ReactNode } from 'react'

export default function Page({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>
      <p className="mt-1.5 mb-8 text-sm font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
      {children ?? (
        <p className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-400">
          Coming soon.
        </p>
      )}
    </>
  )
}

import { useState } from 'react'
import { ArrowUpDown, LayoutGrid, List } from 'lucide-react'
import { SORT_OPTIONS, type SortKey } from '../utils/sort'
import type { Layout } from './ItemGrid'

const SORT = 'relic:sort'
const VIEW = 'relic:view'

/** The chosen order and layout, shared by every page that offers them and remembered in this browser. */
export function useSortAndView() {
  const [sort, setSort] = useState<SortKey>(() => SORT_OPTIONS.find((o) => o.key === localStorage.getItem(SORT))?.key ?? 'newest')
  const [view, setView] = useState<Layout>(() => (localStorage.getItem(VIEW) === 'list' ? 'list' : 'grid'))
  return {
    sort,
    view,
    sortBy: (key: SortKey) => {
      localStorage.setItem(SORT, key)
      setSort(key)
    },
    show: (layout: Layout) => {
      localStorage.setItem(VIEW, layout)
      setView(layout)
    },
  }
}

/** The two controls, kept to the right of whatever row they're in. */
export default function SortAndView({ sort, view, sortBy, show }: ReturnType<typeof useSortAndView>) {
  return (
    <div className="ml-auto flex items-center gap-2">
      <label
        className={`flex items-center gap-2 rounded-full border pl-3.5 text-sm font-semibold focus-within:ring-4 focus-within:ring-indigo-500/20 ${
          sort === 'newest' ? 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300' : 'border-indigo-500 text-indigo-600 dark:text-indigo-300'
        }`}
      >
        <ArrowUpDown size={15} className="shrink-0" />
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => sortBy(e.target.value as SortKey)}
          className="cursor-pointer rounded-full bg-transparent py-1.5 pr-2 outline-none"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.key} value={option.key} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex rounded-full border border-slate-200 dark:border-slate-800 p-0.5">
        {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={view === key}
            onClick={() => show(key)}
            className={`cursor-pointer rounded-full p-1.5 ${view === key ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
          >
            <Icon size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}

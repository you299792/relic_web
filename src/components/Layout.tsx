import { useState, type FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LibraryProvider } from '../data/library'
import Sidebar from './Sidebar'

/** Search and "New item", on every page. */
function TopBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  // Inside a folder, a new item starts in that folder
  const folder = /^\/collections\/([^/]+)/.exec(pathname)?.[1]

  const search = (e: FormEvent) => {
    e.preventDefault()
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search')
    setQuery('')
  }

  return (
    <div className="mb-8 flex justify-end gap-3">
      {/* The Search page has its own box */}
      {pathname !== '/search' && (
        <form onSubmit={search} role="search" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 focus-within:border-indigo-600">
          <Search size={17} className="shrink-0 text-slate-400" />
          <input
            type="search"
            aria-label="Search your items"
            placeholder="Search items, tags, notes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-3 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none"
          />
        </form>
      )}
      {pathname !== '/items/new' && (
        <Link
          to={folder ? `/items/new?folder=${folder}` : '/items/new'}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <Plus size={16} /> New item
        </Link>
      )}
    </div>
  )
}

/** The frame around every signed-in page: a sidebar, or a menu bar on narrow screens. */
export default function Layout() {
  return (
    <LibraryProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 md:flex">
        <Sidebar />
        <main className="min-w-0 flex-1 px-5 py-6 md:px-8">
          <div className="mx-auto max-w-[90rem]">
            <TopBar />
            <Outlet />
          </div>
        </main>
      </div>
    </LibraryProvider>
  )
}

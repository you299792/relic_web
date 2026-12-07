import { useState, type FormEvent } from 'react'
import { Folder, House, Plus, Search, Tag, Trash2, User, Waypoints } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LibraryProvider, useLibrary } from '../data/library'
import { displayName } from '../utils/auth'
import { activeCollections } from '../utils/trash'

const SECTIONS = [
  { to: '/', label: 'Home', icon: House },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/collections', label: 'Collections', icon: Folder },
  { to: '/relations', label: 'Relations', icon: Waypoints },
  { to: '/tags', label: 'Tags', icon: Tag },
  { to: '/trash', label: 'Recently Deleted', icon: Trash2 },
]
/** The most folders listed in the sidebar; the Collections page has them all. */
const SIDEBAR_FOLDERS = 6

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold ${
    isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
  }`

function Sidebar() {
  const { user } = useAuth()
  const { collections } = useLibrary()
  const folders = activeCollections(collections)
    .filter((f) => !f.parentId)
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, SIDEBAR_FOLDERS)
  const name = displayName(user)

  return (
    <aside className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 md:h-screen md:w-60 md:border-b-0 md:border-r">
      <Link to="/" className="flex items-center gap-2.5 px-5 pt-4 md:pt-6">
        <img src="/relic-logo.png" alt="" className="h-8 w-8 object-contain" />
        <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Relic</span>
      </Link>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto p-3 [scrollbar-width:none] md:mt-3 md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto">
        {SECTIONS.map(({ to, label, icon: Icon }) => (
          <div key={to} className="contents">
            <NavLink to={to} end={to === '/' || to === '/collections'} className={navClass}>
              <Icon size={18} className="shrink-0" />
              {label}
            </NavLink>
            {to === '/collections' &&
              folders.map((folder) => (
                <NavLink
                  key={folder.id}
                  to={`/collections/${folder.id}`}
                  className={({ isActive }) =>
                    `hidden items-center gap-2.5 rounded-lg py-1.5 pr-3 pl-11 text-[13px] md:flex ${
                      isActive ? 'font-bold text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-indigo-500'
                    }`
                  }
                >
                  <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: folder.color }} />
                  <span className="truncate">{folder.name}</span>
                </NavLink>
              ))}
          </div>
        ))}
        <NavLink to="/account" className={(state) => `group ${navClass(state)} md:mt-auto`}>
          <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold uppercase text-white group-aria-[current=page]:bg-white group-aria-[current=page]:text-indigo-600 md:flex">
            {name.charAt(0)}
          </span>
          <User size={18} className="shrink-0 md:hidden" />
          <span className="truncate">
            <span className="md:hidden">Account</span>
            <span className="hidden md:inline">{name || 'Account'}</span>
          </span>
        </NavLink>
      </nav>
    </aside>
  )
}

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

/** The frame around every signed-in page: a sidebar, or a scrolling top bar on narrow screens. */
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

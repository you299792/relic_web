import { Folder, House, Search, Tag, Trash2, User, Waypoints } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { LibraryProvider } from '../data/library'

const SECTIONS = [
  { to: '/', label: 'Home', icon: House },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/collections', label: 'Collections', icon: Folder },
  { to: '/relations', label: 'Relations', icon: Waypoints },
  { to: '/tags', label: 'Tags', icon: Tag },
  { to: '/trash', label: 'Recently Deleted', icon: Trash2 },
  { to: '/account', label: 'Account', icon: User },
]

/** The frame around every signed-in page: a sidebar, or a scrolling top bar on narrow screens. */
export default function Layout() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 md:flex">
      <aside className="sticky top-0 z-10 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 md:h-screen md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2.5 px-5 pt-4 md:pt-6">
          <img src="/relic-logo.png" alt="" className="h-8 w-8 object-contain" />
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Relic</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 [scrollbar-width:none] md:mt-3 md:flex-col">
          {SECTIONS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-4xl">
          <LibraryProvider>
            <Outlet />
          </LibraryProvider>
        </div>
      </main>
    </div>
  )
}

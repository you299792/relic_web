import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LibraryProvider, useLibrary } from '../data/library'
import { recordRecentSearch } from '../hooks/useRecentSearches'
import Sidebar from './Sidebar'

const box =
  'flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 focus-within:border-indigo-600'
const field = 'min-w-0 flex-1 bg-transparent py-3 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none'

/** On the folder pages the box looks only through folders, and narrows the page as you type. */
function FolderSearch({ folderId }: { folderId?: string }) {
  const { collections } = useLibrary()
  const [params, setParams] = useSearchParams()
  const searched = params.get('q') ?? ''
  const [text, setText] = useState(searched)
  const name = collections.find((c) => c.id === folderId)?.name
  const label = folderId ? `Search in ${name ?? 'this folder'}` : 'Search folders and their items'

  // Following a link to the same page without the search empties the box too
  useEffect(() => {
    if (!searched) setText('')
  }, [searched])

  const change = (value: string) => {
    setText(value)
    setParams(value.trim() ? { q: value } : {}, { replace: true })
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} role="search" className={box}>
      <Search size={17} className="shrink-0 text-slate-400" />
      <input type="search" aria-label={label} placeholder={`${label}...`} value={text} onChange={(e) => change(e.target.value)} className={field} />
    </form>
  )
}

/** Search and "New item", on every page except Help, About, Privacy and Relations. */
function TopBar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  // Inside a folder, a new item starts in that folder
  const folder = /^\/collections\/([^/]+)/.exec(pathname)?.[1]
  const folderPage = !!folder || pathname === '/collections'

  const search = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (trimmed) recordRecentSearch(user?.id, trimmed)
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
    setQuery('')
  }

  // Pages to read have nothing to search or add; Relations has its own search and button
  if (['/help', '/about', '/privacy', '/relations'].includes(pathname)) return null

  return (
    <div className="mb-8 flex justify-end gap-3 md:sticky md:top-0 md:z-30 md:-mx-8 md:-mt-6 md:mb-6 md:bg-slate-50/95 md:px-8 md:pt-6 md:pb-4 md:backdrop-blur-md md:dark:bg-slate-950/95">
      {folderPage ? (
        // Starts afresh in each folder
        <FolderSearch key={pathname} folderId={folder} />
      ) : (
        // The Search page has its own box
        pathname !== '/search' && (
          <form onSubmit={search} role="search" className={box}>
            <Search size={17} className="shrink-0 text-slate-400" />
            <input
              type="search"
              aria-label="Search your items"
              placeholder="Search items, tags, notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={field}
            />
          </form>
        )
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

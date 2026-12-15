import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FileText, Link as LinkIcon, Paperclip, Plus, Search, X } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LibraryProvider, useLibrary } from '../data/library'
import { recordRecentSearch } from '../hooks/useRecentSearches'
import { searchItems } from '../utils/search'
import { activeCollections, isDeleted } from '../utils/trash'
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
    const next = new URLSearchParams(params)
    if (value.trim()) next.set('q', value)
    else next.delete('q')
    setParams(next, { replace: true })
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} role="search" className={box}>
      <Search size={17} className="shrink-0 text-slate-400" />
      <input type="search" aria-label={label} placeholder={`${label}...`} value={text} onChange={(e) => change(e.target.value)} className={field} />
    </form>
  )
}

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }

/** Live search box: filters Home directly via `?q=`, or shows instant results in a dropdown on other pages. */
function GlobalSearch() {
  const { user } = useAuth()
  const { items, collections } = useLibrary()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const isHome = pathname === '/'
  const urlQuery = isHome ? (params.get('q') ?? '') : ''
  const [localQuery, setLocalQuery] = useState('')
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const query = isHome ? urlQuery : localQuery

  // Close the dropdown on route change or outside click
  useEffect(() => {
    setOpen(false)
    if (!isHome) setLocalQuery('')
  }, [pathname, isHome])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [open])

  const change = (value: string) => {
    if (isHome) {
      const next = new URLSearchParams(params)
      if (value.trim()) next.set('q', value)
      else next.delete('q')
      setParams(next, { replace: true })
    } else {
      setLocalQuery(value)
      setOpen(!!value.trim())
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (trimmed) recordRecentSearch(user?.id, trimmed)
  }

  const trimmed = query.trim()
  const live = !isHome && trimmed ? items.filter((i) => !isDeleted(i)) : []
  const folderNames = !isHome && trimmed ? new Map(activeCollections(collections).map((c) => [c.id, c.name])) : new Map()
  const matches = !isHome && trimmed ? searchItems(live, trimmed, 'All', folderNames).slice(0, 8) : []

  return (
    <div ref={wrapRef} className="relative min-w-0 flex-1">
      <form onSubmit={submit} role="search" className={box}>
        <Search size={17} className="shrink-0 text-slate-400" />
        <input
          type="search"
          aria-label="Search your items"
          placeholder="Search items, tags, notes..."
          value={query}
          onFocus={() => {
            if (!isHome && trimmed) setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false)
          }}
          onChange={(e) => change(e.target.value)}
          className={`${field} [&::-webkit-search-cancel-button]:hidden`}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              change('')
              setOpen(false)
            }}
            className="shrink-0 cursor-pointer text-slate-400 hover:text-indigo-500"
          >
            <X size={16} />
          </button>
        )}
      </form>

      {!isHome && open && trimmed && (
        <div className="absolute right-0 left-0 z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl shadow-slate-950/20">
          {matches.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-400">No items match “{trimmed}”.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto">
              {matches.map((item) => {
                const Icon = ICONS[item.category] ?? FileText
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        recordRecentSearch(user?.id, trimmed)
                        setOpen(false)
                        setLocalQuery('')
                        navigate(`/items/${item.id}`)
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Icon size={15} className="shrink-0 text-indigo-500" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.title}</span>
                        {(item.note || item.source) && (
                          <span className="block truncate text-xs text-slate-400">{item.note || item.source}</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Search and "New item", on every page except Help, About, Privacy and Relations. */
function TopBar() {
  const { pathname } = useLocation()
  // Inside a folder, a new item starts in that folder
  const folder = /^\/collections\/([^/]+)/.exec(pathname)?.[1]
  const folderPage = !!folder || pathname === '/collections'

  // Pages to read have nothing to search or add; Relations has its own search and button
  if (['/help', '/about', '/privacy', '/relations'].includes(pathname)) return null

  return (
    <div className="mb-8 flex justify-end gap-3 md:sticky md:top-0 md:z-30 md:-mx-8 md:-mt-6 md:mb-6 md:bg-slate-50/95 md:px-8 md:pt-6 md:pb-4 md:backdrop-blur-md md:dark:bg-slate-950/95">
      {folderPage ? (
        // Starts afresh in each folder
        <FolderSearch key={pathname} folderId={folder} />
      ) : (
        // The Search page has its own box
        pathname !== '/search' && <GlobalSearch />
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

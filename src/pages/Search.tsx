import { Clock, FileText, Image, LayoutGrid, Link as LinkIcon, Newspaper, Search as SearchIcon, SearchX, X, type LucideIcon } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Discover from '../components/Discover'
import Empty from '../components/Empty'
import ItemGrid from '../components/ItemGrid'
import { useAuth } from '../context/AuthContext'
import { useLibrary } from '../data/library'
import { useRecentSearches } from '../hooks/useRecentSearches'
import { popularTags, searchItems, SEARCH_FILTERS, type SearchFilter } from '../utils/search'
import { activeCollections, isDeleted } from '../utils/trash'

const FILTER_ICONS: Record<SearchFilter, LucideIcon> = {
  All: LayoutGrid,
  Articles: Newspaper,
  Images: Image,
  Notes: FileText,
  Links: LinkIcon,
}

const TAG_TINTS = [
  'bg-indigo-500/15 text-indigo-500',
  'bg-amber-500/15 text-amber-500',
  'bg-emerald-500/15 text-emerald-500',
  'bg-pink-500/15 text-pink-500',
  'bg-sky-500/15 text-sky-500',
]

export default function Search() {
  const { user } = useAuth()
  const { items, collections, loading, error } = useLibrary()
  const { recent, addRecent, clearRecent } = useRecentSearches(user?.id)
  // Kept in the address, so going back from an item returns to the same results
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const filter = SEARCH_FILTERS.find((f) => f === params.get('type')) ?? 'All'

  const update = (q: string, type: string) => {
    const next: Record<string, string> = {}
    if (q) next.q = q
    if (type !== 'All') next.type = type
    setParams(next, { replace: true })
  }

  const live = items.filter((i) => !isDeleted(i))
  const folderNames = new Map(activeCollections(collections).map((c) => [c.id, c.name]))
  const searching = !!query.trim() || filter !== 'All'
  const results = searching ? searchItems(live, query, filter, folderNames) : []
  const tags = popularTags(live, 10)

  return (
    <>
      <header className="rounded-3xl border border-indigo-100 dark:border-indigo-900/50 bg-linear-to-br from-indigo-100 via-white to-pink-50 dark:from-indigo-950 dark:via-slate-900 dark:to-slate-900 px-5 py-8 text-center sm:px-8 sm:py-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Search</h1>
        <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
          Find anything in your archive, or something new on the web.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addRecent(query)
          }}
          role="search"
          className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-5 shadow-lg shadow-indigo-500/10 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/20"
        >
          <SearchIcon size={20} className="shrink-0 text-indigo-500" />
          <input
            type="search"
            autoFocus
            aria-label="Search"
            placeholder="Search items, tags, notes..."
            value={query}
            onChange={(e) => update(e.target.value, filter)}
            className="min-w-0 flex-1 bg-transparent py-4 text-base font-medium text-slate-800 dark:text-slate-100 outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => update('', filter)} className="cursor-pointer text-slate-400 hover:text-indigo-500">
              <X size={18} />
            </button>
          )}
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {SEARCH_FILTERS.map((option) => {
            const Icon = FILTER_ICONS[option]
            const active = filter === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => update(query, option)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                <Icon size={14} />
                {option}
                {!loading && (
                  <span className={`text-xs ${active ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {searchItems(live, query, option, folderNames).length}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </header>

      {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      {loading ? (
        <p className="mt-6 text-sm text-slate-400">Loading…</p>
      ) : searching ? (
        <section className="mt-8">
          <h2 className="mb-4 font-bold break-words text-slate-800 dark:text-slate-100">
            {results.length} {results.length === 1 ? 'result' : 'results'}
            {query.trim() && <span className="font-medium text-slate-400"> for “{query.trim()}”</span>}
          </h2>
          {results.length > 0 ? (
            <div onClick={() => addRecent(query)}>
              <ItemGrid items={results} empty="" />
            </div>
          ) : (
            <Empty icon={SearchX}>Nothing in your archive matches. Try another word or filter.</Empty>
          )}
        </section>
      ) : (
        <>
          {recent.length > 0 && (
            <section className="mt-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                  <Clock size={17} className="text-slate-400" /> Recent searches
                </h2>
                <button
                  type="button"
                  onClick={clearRecent}
                  className="cursor-pointer text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      addRecent(term)
                      update(term, filter)
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}
          {tags.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 font-bold text-slate-800 dark:text-slate-100">Browse by tag</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
                {tags.map((tag, index) => {
                  const count = live.filter((i) => i.tags.includes(tag)).length
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => update(`#${tag}`, filter)}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-left transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg"
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold ${TAG_TINTS[index % TAG_TINTS.length]}`}>#</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{tag}</span>
                        <span className="block text-xs text-slate-400">{count} {count === 1 ? 'item' : 'items'}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
      {!loading && !error && <Discover query={query} />}
    </>
  )
}

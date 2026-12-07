import { Search as SearchIcon } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Discover from '../components/Discover'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import { popularTags, searchItems, SEARCH_FILTERS } from '../utils/search'
import { activeCollections, isDeleted } from '../utils/trash'

export default function Search() {
  const { items, collections, loading, error } = useLibrary()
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
  const tags = popularTags(live, 10)

  return (
    <Page title="Search" subtitle="Find anything in your archive.">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 focus-within:border-indigo-600">
        <SearchIcon size={18} className="text-slate-400" />
        <input
          type="search"
          autoFocus
          aria-label="Search"
          placeholder="Search items, tags, notes..."
          value={query}
          onChange={(e) => update(e.target.value, filter)}
          className="min-w-0 flex-1 bg-transparent py-3.5 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none"
        />
      </div>
      <div className="my-4 flex flex-wrap gap-2">
        {SEARCH_FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => update(query, option)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold ${
              filter === option ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : searching ? (
        <ItemGrid items={searchItems(live, query, filter, folderNames)} empty="Nothing matches." />
      ) : (
        tags.length > 0 && (
          <>
            <h2 className="mt-6 mb-3 font-bold text-slate-800 dark:text-slate-100">Suggested Tags</h2>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button key={tag} type="button" onClick={() => update(`#${tag}`, filter)} className="cursor-pointer text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                  #{tag}
                </button>
              ))}
            </div>
          </>
        )
      )}
      {!loading && !error && <Discover query={query} />}
    </Page>
  )
}

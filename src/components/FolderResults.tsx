import { Folder, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../data/library'
import { folderPath, sortFolders, type FolderSortKey } from '../utils/folders'
import { searchItems, searchTerms } from '../utils/search'
import { activeCollections, folderTreeIds } from '../utils/trash'
import { isShown } from '../utils/hidden'
import { matchesItemFilter, type ItemFilterKey } from '../utils/itemFilters'
import Empty from './Empty'
import ItemGrid, { type Layout } from './ItemGrid'

const heading = 'mb-3 text-sm font-bold text-slate-900 dark:text-slate-50'

/**
 * What a search on the folder pages finds: folders, and items that are in one.
 * With `within`, only that folder's subfolders and items, at any depth.
 */
export default function FolderResults({ query, within, layout, filter = null, folderSort = 'name-asc' }: { query: string; within?: string; layout: Layout; filter?: ItemFilterKey; folderSort?: FolderSortKey }) {
  const { collections, items } = useLibrary()
  const active = activeCollections(collections)
  const scope = new Set(within ? folderTreeIds(active, within) : active.map((f) => f.id))
  const terms = searchTerms(query)

  const folders = sortFolders(
    active.filter((f) => f.id !== within && scope.has(f.id) && terms.every((term) => f.name.toLowerCase().includes(term))),
    items,
    folderSort,
  )
  // The folder being searched doesn't count as a match, or its name would find everything in it
  const names = new Map(active.filter((f) => f.id !== within).map((f) => [f.id, f.name]))
  const found = searchItems(
    items.filter((i) => isShown(i) && i.collectionId && scope.has(i.collectionId)),
    query,
    'All',
    names,
  ).filter((item) => matchesItemFilter(item, filter))

  if (folders.length === 0 && found.length === 0) {
    return (
      <Empty icon={SearchX}>
        No {within ? 'subfolders or items in this folder' : 'folders or filed items'} match “{query.trim()}”.{' '}
        <Link to={`/search?q=${encodeURIComponent(query.trim())}`} className="font-bold text-indigo-500">
          Search everything
        </Link>
      </Empty>
    )
  }

  return (
    <div role="region" aria-label="Search results">
      {folders.length > 0 && (
        <section className="mb-6">
          <h2 className={heading}>Folders ({folders.length})</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-4">
            {folders.map((folder) => {
              const parents = folderPath(active, folder.id).slice(0, -1)
              return (
                <li key={folder.id}>
                  <Link
                    to={`/collections/${folder.id}`}
                    className="flex h-full items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${folder.color}26` }}>
                      <Folder size={22} color={folder.color} fill={folder.color} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-slate-900 dark:text-slate-100">{folder.name}</span>
                      <span className="block truncate text-xs text-slate-400">
                        {parents.length ? `In ${parents.map((p) => p.name).join(' / ')}` : 'Folder'}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {found.length > 0 && (
        <section>
          <h2 className={heading}>Items ({found.length})</h2>
          <ItemGrid items={found} layout={layout} empty="" />
        </section>
      )}
    </div>
  )
}

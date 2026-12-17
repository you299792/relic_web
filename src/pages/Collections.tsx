import { ArrowUpDown, FolderPlus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FolderResults from '../components/FolderResults'
import Folders from '../components/Folders'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import { useSortAndView } from '../components/SortAndView'
import { activeCollections } from '../utils/trash'
import { isShown } from '../utils/hidden'
import { FOLDER_SORT_OPTIONS } from '../utils/folders'

export default function Collections() {
  const { collections, items, loading, error } = useLibrary()
  const [addingFolder, setAddingFolder] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q')?.trim() ?? ''
  const folderSort = FOLDER_SORT_OPTIONS.find((option) => option.key === searchParams.get('folderSort'))?.key ?? 'name-asc'
  const { view } = useSortAndView()

  const folders = activeCollections(collections)
  const ids = new Set(folders.map((f) => f.id))
  const filed = items.filter((i) => i.collectionId && ids.has(i.collectionId) && isShown(i)).length
  const subtitle =
    loading || folders.length === 0
      ? 'Group what belongs together.'
      : `${folders.length} ${folders.length === 1 ? 'folder' : 'folders'} holding ${filed} ${filed === 1 ? 'item' : 'items'}`

  const changeFolderSort = (value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value === 'name-asc') next.delete('folderSort')
    else next.set('folderSort', value)
    setSearchParams(next, { replace: true })
  }

  return (
    <Page title="Collections" subtitle={subtitle}>
      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading…</p> : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setAddingFolder((adding) => !adding)}
              aria-expanded={addingFolder}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              <FolderPlus size={16} />
              {addingFolder ? 'Cancel' : 'New folder'}
            </button>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 pl-3.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <ArrowUpDown size={15} className="shrink-0" />
              <span>Sort folders</span>
              <select
                aria-label="Sort folders by"
                value={folderSort}
                onChange={(event) => changeFolderSort(event.target.value)}
                className="cursor-pointer rounded-full bg-transparent py-1.5 pr-3 outline-none"
              >
                {FOLDER_SORT_OPTIONS.map((option) => (
                  <option key={option.key} value={option.key} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {query && (
            <Folders
              parentId={null}
              sort={folderSort}
              adding={addingFolder}
              onAddingChange={setAddingFolder}
              showAddCard={false}
              formOnly
              overlayForm
            />
          )}
          {query ? (
            <FolderResults query={query} layout={view} folderSort={folderSort} />
          ) : (
            <Folders
              parentId={null}
              sort={folderSort}
              adding={addingFolder}
              onAddingChange={setAddingFolder}
              showAddCard={false}
              overlayForm
            />
          )}
        </>
      )}
    </Page>
  )
}

import { useState } from 'react'
import { ArrowLeft, ChevronRight, Folder as FolderIcon, ListPlus, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AddToFolder from '../components/AddToFolder'
import Empty from '../components/Empty'
import FolderResults from '../components/FolderResults'
import Folders from '../components/Folders'
import ItemGrid from '../components/ItemGrid'
import SortAndView, { useSortAndView } from '../components/SortAndView'
import { useDialog } from '../components/Dialog'
import Dropdown, { Divider, Entry, Panel } from '../components/Dropdown'
import { trashFolder, updateFolder } from '../data/api'
import { useLibrary } from '../data/library'
import { activeCollections, folderTreeIds, isDeleted } from '../utils/trash'
import { folderPath } from '../utils/folders'
import { sortItems } from '../utils/sort'
import { isHidden, isShown } from '../utils/hidden'
import { ITEM_FILTERS, matchesItemFilter } from '../utils/itemFilters'

export default function Collection() {
  const { id = '' } = useParams()
  const { collections, items, loading, error, reload } = useLibrary()
  const navigate = useNavigate()
  const dialog = useDialog()
  const [failed, setFailed] = useState<string | null>(null)
  const controls = useSortAndView()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q')?.trim() ?? ''
  const activeFilter = ITEM_FILTERS.find((option) => option.key && option.key === searchParams.get('type')) ?? ITEM_FILTERS[0]
  const filter = activeFilter.key
  // Which folder the picker is open for, so it doesn’t follow along to another one
  const [addingTo, setAddingTo] = useState<string | null>(null)

  const active = activeCollections(collections)
  const folder = active.find((f) => f.id === id)

  if (loading) return <p className="text-sm text-slate-400">Loading…</p>
  if (!folder) {
    return (
      <p className="text-sm text-slate-400">
        {error ?? 'This folder isn’t here. It may have been deleted.'}{' '}
        <Link to="/collections" className="font-bold text-indigo-500">All folders</Link>
      </p>
    )
  }

  const inside = items.filter((i) => i.collectionId === id && isShown(i))
  const filteredInside = inside.filter((item) => matchesItemFilter(item, filter))
  const hiddenHere = items.filter((i) => i.collectionId === id && !isDeleted(i) && isHidden(i)).length
  const treeIds = new Set(folderTreeIds(collections, id))
  const treeItems = items.filter((i) => i.collectionId && treeIds.has(i.collectionId) && !isDeleted(i)).length

  const change = async (action: () => Promise<void>) => {
    setFailed(null)
    try {
      await action()
      await reload()
      return true
    } catch (err) {
      console.error('Failed to change the folder:', err)
      setFailed('That didn’t work. Try again.')
      return false
    }
  }

  const rename = async () => {
    const name = await dialog.prompt({ title: 'Rename folder', label: 'Folder name', initial: folder.name, confirmLabel: 'Rename' })
    if (name && name !== folder.name) void change(() => updateFolder(id, { name }))
  }

  const remove = async (withItems: boolean) => {
    const parent = folder.parentId
    if (await change(() => trashFolder(collections, id, withItems))) {
      navigate(parent ? `/collections/${parent}` : '/collections', { replace: true })
    }
  }

  const askToDelete = async () => {
    const answer = await dialog.choose({
      title: `Delete “${folder.name}”?`,
      message:
        `This folder${treeIds.size > 1 ? ' and its subfolders' : ''} will move to Recently Deleted.` +
        (treeItems > 0 ? ' Choose what happens to the items inside.' : ''),
      actions:
        treeItems > 0
          ? [
              { value: 'folder', label: 'Folder only (items stay on Home)', tone: 'plain' },
              { value: 'all', label: `Folder and its ${treeItems} ${treeItems === 1 ? 'item' : 'items'}`, tone: 'danger' },
            ]
          : [{ value: 'folder', label: 'Delete folder', tone: 'danger' }],
    })
    if (answer) await remove(answer.value === 'all')
  }

  const addExisting = (
    <button
      type="button"
      onClick={() => setAddingTo(id)}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-indigo-700"
    >
      <ListPlus size={16} /> Add Items
    </button>
  )
  const selectFilter = (key: typeof filter) => {
    const next = new URLSearchParams(searchParams)
    if (key) next.set('type', key)
    else next.delete('type')
    setSearchParams(next, { replace: true })
  }

  const filterButtons = (
    <div role="group" aria-label="Filter items by type" className="flex flex-wrap items-center gap-2">
      {ITEM_FILTERS.map(({ key, label }) => (
        <button
          key={label}
          type="button"
          onClick={() => selectFilter(key)}
          aria-pressed={filter === key}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold ${
            filter === key
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )

  return (
    <>
      <header
        className="mb-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7"
        style={{ backgroundImage: `linear-gradient(135deg, ${folder.color}40, ${folder.color}08 70%)` }}
      >
        <nav aria-label="Folder path" className="mb-4 flex flex-wrap items-center gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-3 py-2 hover:border-indigo-500 hover:text-indigo-500"
          >
            <ArrowLeft size={15} /> Back to collections
          </Link>
          {folderPath(active, id).slice(0, -1).map((parent) => (
            <span key={parent.id} className="inline-flex items-center gap-1.5">
              <ChevronRight size={14} />
              <Link to={`/collections/${parent.id}`} className="hover:text-indigo-500">{parent.name}</Link>
            </span>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-4">
          <FolderIcon size={52} color={folder.color} fill={folder.color} className="shrink-0" />
          <div className="min-w-0 flex-1 basis-48">
            <h1 className="break-words text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{folder.name}</h1>
            <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
              {inside.length} {inside.length === 1 ? 'item' : 'items'}
              {hiddenHere > 0 && (
                <>
                  {' · '}
                  <Link to="/hidden" className="hover:text-indigo-500 hover:underline">{hiddenHere} hidden</Link>
                </>
              )}
            </p>
          </div>
          <Dropdown
            label="Folder options"
            size={20}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center self-start rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-200 hover:border-indigo-500 aria-expanded:border-indigo-500"
          >
            {(anchor, close) => {
              const pick = (run: () => Promise<void>) => () => {
                close()
                void run()
              }
              return (
                <Panel anchor={anchor} label={`Options for ${folder.name}`}>
                  <Entry icon={Pencil} onClick={pick(rename)}>
                    Rename
                  </Entry>
                  <Divider />
                  <Entry icon={Trash2} danger onClick={pick(askToDelete)}>
                    Delete folder
                  </Entry>
                </Panel>
              )
            }}
          </Dropdown>
        </div>
      </header>

      {failed && <p role="alert" className="mb-4 text-sm text-red-500">{failed}</p>}

      {query ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {filterButtons}
          </div>
          <FolderResults query={query} within={id} layout={controls.view} filter={filter} />
        </>
      ) : (
        <>
          <Folders key={id} parentId={id} />
          {inside.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="mr-1 text-sm font-bold text-slate-900 dark:text-slate-50">Items</h2>
              {filterButtons}
              {addExisting}
              <SortAndView {...controls} />
            </div>
          )}
          {inside.length === 0 ? (
            <Empty action={addExisting}>No items in this folder yet. “New item” above saves straight into it, or add some you already have.</Empty>
          ) : (
            <ItemGrid
              items={sortItems(filteredInside, controls.sort)}
              layout={controls.view}
              empty={`No ${activeFilter.label.toLowerCase()} in this folder yet.`}
            />
          )}
        </>
      )}
      {addingTo === id && <AddToFolder folder={folder} onClose={() => setAddingTo(null)} />}
    </>
  )
}

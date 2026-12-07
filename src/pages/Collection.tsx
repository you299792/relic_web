import { useState } from 'react'
import { ChevronRight, Folder as FolderIcon, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Folders from '../components/Folders'
import ItemGrid from '../components/ItemGrid'
import { trashFolder, updateFolder } from '../data/api'
import { useLibrary } from '../data/library'
import { activeCollections, folderTreeIds, isDeleted } from '../utils/trash'
import { folderPath } from '../utils/folders'

const plain = 'cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-bold text-slate-700 dark:text-slate-200'

export default function Collection() {
  const { id = '' } = useParams()
  const { collections, items, loading, error, reload } = useLibrary()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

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

  const inside = items.filter((i) => i.collectionId === id && !isDeleted(i))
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

  const rename = () => {
    const name = window.prompt('Rename folder', folder.name)?.trim()
    if (name && name !== folder.name) void change(() => updateFolder(id, { name }))
  }

  const remove = async (withItems: boolean) => {
    const parent = folder.parentId
    if (await change(() => trashFolder(collections, id, withItems))) {
      navigate(parent ? `/collections/${parent}` : '/collections', { replace: true })
    }
  }

  const action =
    'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-bold'

  return (
    <>
      <header
        className="mb-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7"
        style={{ backgroundImage: `linear-gradient(135deg, ${folder.color}40, ${folder.color}08 70%)` }}
      >
        <nav aria-label="Folder path" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400">
          <Link to="/collections" className="hover:text-indigo-500">Collections</Link>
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
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={rename} className={`${action} text-slate-700 dark:text-slate-200 hover:border-indigo-500`}>
              <Pencil size={14} /> Rename
            </button>
            <button type="button" onClick={() => setDeleting(true)} className={`${action} text-red-500 hover:border-red-500`}>
              <Trash2 size={14} /> Delete folder
            </button>
          </div>
        </div>
      </header>

      {deleting && (
        <div className="mb-6 rounded-2xl border border-red-300 dark:border-red-900 p-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Move this folder{treeIds.size > 1 ? ' and its subfolders' : ''} to Recently Deleted?
            {treeItems > 0 && ' Choose what happens to the items inside.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => void remove(false)} className={plain}>
              {treeItems > 0 ? 'Folder only (items stay on Home)' : 'Delete'}
            </button>
            {treeItems > 0 && (
              <button type="button" onClick={() => void remove(true)} className="cursor-pointer rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white">
                Folder and its {treeItems} {treeItems === 1 ? 'item' : 'items'}
              </button>
            )}
            <button type="button" onClick={() => setDeleting(false)} className="cursor-pointer text-sm font-bold text-slate-500">
              Cancel
            </button>
          </div>
        </div>
      )}
      {failed && <p role="alert" className="mb-4 text-sm text-red-500">{failed}</p>}

      <Folders key={id} parentId={id} />
      <ItemGrid items={inside} empty="No items in this folder yet. “New item” above saves straight into it." />
    </>
  )
}

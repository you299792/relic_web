import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Folders from '../components/Folders'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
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

  return (
    <>
      <nav aria-label="Folder path" className="mb-4 flex flex-wrap gap-1.5 text-sm font-bold text-slate-400">
        <Link to="/collections" className="hover:text-indigo-500">Collections</Link>
        {folderPath(active, id).slice(0, -1).map((parent) => (
          <span key={parent.id}>
            / <Link to={`/collections/${parent.id}`} className="hover:text-indigo-500">{parent.name}</Link>
          </span>
        ))}
      </nav>
      <Page title={folder.name} subtitle={`${inside.length} ${inside.length === 1 ? 'item' : 'items'}`}>
        <div className="mb-6 flex flex-wrap gap-3">
          <Link
            to={`/items/new?folder=${id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
          >
            <Plus size={16} /> New item
          </Link>
          <button type="button" onClick={rename} className={plain}>Rename</button>
          <button type="button" onClick={() => setDeleting(true)} className="cursor-pointer px-2 text-sm font-bold text-red-500">
            Delete folder
          </button>
        </div>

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
        <ItemGrid items={inside} empty="No items in this folder." />
      </Page>
    </>
  )
}

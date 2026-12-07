import { useState, type FormEvent } from 'react'
import { Folder, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createFolder } from '../data/api'
import { useLibrary } from '../data/library'
import { activeCollections, isDeleted } from '../utils/trash'
import { FOLDER_COLORS } from '../utils/folders'

/** The folders directly inside `parentId`, with a form to add another. */
export default function Folders({ parentId }: { parentId: string | null }) {
  const { user } = useAuth()
  const { collections, items, reload } = useLibrary()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(FOLDER_COLORS[0])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const folders = activeCollections(collections)
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort((a, b) => a.name.localeCompare(b.name))

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || busy) return
    if (!name.trim()) return setError('Enter a name for the folder.')
    setError(null)
    setBusy(true)
    try {
      await createFolder(user.id, name, color, parentId)
      await reload()
      setName('')
      setAdding(false)
    } catch (err) {
      console.error('Failed to create the folder:', err)
      setError('Couldn’t create the folder. Try again.')
    }
    setBusy(false)
  }

  return (
    <div className="mb-8">
      {folders.length > 0 && (
        <ul className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {folders.map((folder) => {
            const count = items.filter((i) => i.collectionId === folder.id && !isDeleted(i)).length
            return (
              <li key={folder.id}>
                <Link
                  to={`/collections/${folder.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-500"
                >
                  <Folder size={22} color={folder.color} fill={folder.color} />
                  <span className="min-w-0 flex-1 truncate font-bold text-slate-900 dark:text-slate-100">{folder.name}</span>
                  <span className="text-xs font-semibold text-slate-400">{count}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {adding ? (
        <form onSubmit={add} className="max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <input
            autoFocus
            aria-label="Folder name"
            placeholder="Folder name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-600"
          />
          <div role="radiogroup" aria-label="Folder color" className="mt-3 flex gap-2">
            {FOLDER_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={color === option}
                aria-label={option}
                onClick={() => setColor(option)}
                style={{ background: option }}
                className={`h-7 w-7 cursor-pointer rounded-full ${color === option ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
              />
            ))}
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
          <div className="mt-4 flex gap-3">
            <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:bg-indigo-300">
              {busy ? 'Creating…' : 'Create folder'}
            </button>
            <button type="button" onClick={() => setAdding(false)} className="cursor-pointer text-sm font-bold text-slate-500">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-bold text-slate-700 dark:text-slate-200"
        >
          <Plus size={16} /> {parentId ? 'New subfolder' : 'New folder'}
        </button>
      )}
    </div>
  )
}

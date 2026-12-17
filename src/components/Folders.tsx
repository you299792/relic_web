import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FileText, Folder, FolderPlus, Link as LinkIcon, Paperclip, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createFolder } from '../data/api'
import { useLibrary } from '../data/library'
import type { Collection } from '../types/models'
import { activeCollections } from '../utils/trash'
import { FOLDER_COLORS, sortFolders, type FolderSortKey } from '../utils/folders'
import { isShown } from '../utils/hidden'

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }
/** The newest items named on a folder's card. */
const PEEK = 3

const card =
  'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg'
const dashed =
  'flex w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 font-bold text-slate-500 dark:text-slate-400 hover:border-indigo-500 hover:text-indigo-500'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** The folders directly inside `parentId`, with a way to add another. */
export default function Folders({
  parentId,
  sort = 'name-asc',
  adding: controlledAdding,
  onAddingChange,
  showAddCard = true,
  formOnly = false,
  overlayForm = false,
}: {
  parentId: string | null
  sort?: FolderSortKey
  adding?: boolean
  onAddingChange?: (adding: boolean) => void
  showAddCard?: boolean
  formOnly?: boolean
  overlayForm?: boolean
}) {
  const { user } = useAuth()
  const { collections, items, reload } = useLibrary()
  const [localAdding, setLocalAdding] = useState(false)
  const adding = controlledAdding ?? localAdding
  const setAdding = (value: boolean) => {
    if (controlledAdding === undefined) setLocalAdding(value)
    onAddingChange?.(value)
  }
  const [name, setName] = useState('')
  const [color, setColor] = useState(FOLDER_COLORS[0])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  const active = activeCollections(collections)
  const folders = sortFolders(active.filter((f) => (f.parentId ?? null) === parentId), items, sort)
  // The top level gets large cards; inside a folder, subfolders stay small above its items
  const large = parentId === null

  useEffect(() => {
    if (!overlayForm || !adding) return
    const element = dialog.current
    if (!element) return
    if (!element.open) element.showModal()
    return () => {
      if (element.open) element.close()
    }
  }, [adding, overlayForm])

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

  const details = (folder: Collection) => {
    const inside = items.filter((i) => i.collectionId === folder.id && isShown(i))
    const subfolders = active.filter((f) => f.parentId === folder.id).length
    return { inside, summary: plural(inside.length, 'item') + (subfolders ? ` · ${plural(subfolders, 'subfolder')}` : '') }
  }

  const form = (
    <form onSubmit={add} className={overlayForm ? 'p-6 pt-2' : 'h-full rounded-2xl border border-indigo-500 bg-white dark:bg-slate-900 p-4 ring-4 ring-indigo-500/20'}>
      <div className="flex items-center gap-3">
        <Folder size={28} color={color} fill={color} className="shrink-0" />
        <input
          autoFocus
          aria-label="Folder name"
          placeholder="Folder name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-600"
        />
      </div>
      <div role="radiogroup" aria-label="Folder color" className="mt-4 flex flex-wrap gap-2.5">
        {FOLDER_COLORS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={color === option}
            aria-label={option}
            onClick={() => setColor(option)}
            style={{ background: option }}
            className={`h-6 w-6 cursor-pointer rounded-full ${color === option ? 'ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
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
  )

  const overlay = overlayForm && adding ? (
    <dialog
      ref={dialog}
      aria-labelledby="create-folder-title"
      onCancel={(event) => {
        event.preventDefault()
        setAdding(false)
      }}
      onMouseDown={(event) => event.target === event.currentTarget && setAdding(false)}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/40"
    >
      <div className="flex items-center justify-between px-6 pt-6">
        <h2 id="create-folder-title" className="text-lg font-extrabold text-slate-900 dark:text-slate-50">Create a folder</h2>
        <button type="button" aria-label="Close" onClick={() => setAdding(false)} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
          <X size={18} />
        </button>
      </div>
      {form}
    </dialog>
  ) : null

  if (formOnly) {
    if (overlayForm) return overlay
    return adding ? <ul className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4"><li>{form}</li></ul> : null
  }

  return (
    <>
      {overlay}
      <ul className={`mb-8 grid gap-4 ${large ? 'grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] items-start'}`}>
        {folders.map((folder) => {
        const { inside, summary } = details(folder)
        return (
          <li key={folder.id}>
            {large ? (
              <Link to={`/collections/${folder.id}`} className={`${card} flex h-full flex-col overflow-hidden`}>
                <div
                  className="flex items-center justify-between px-5 py-5"
                  style={{ background: `linear-gradient(135deg, ${folder.color}40, ${folder.color}0d)` }}
                >
                  <Folder size={44} color={folder.color} fill={folder.color} />
                  <span className="rounded-full bg-white/80 dark:bg-slate-950/60 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {inside.length}
                  </span>
                </div>
                <div className="flex-1 p-5 pt-4">
                  <h2 className="truncate text-lg font-bold text-slate-900 dark:text-slate-100">{folder.name}</h2>
                  <p className="text-xs font-semibold text-slate-400">{summary}</p>
                  <ul className="mt-3 space-y-1.5">
                    {inside.slice(0, PEEK).map((item) => {
                      const Icon = ICONS[item.category] ?? FileText
                      return (
                        <li key={item.id} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <Icon size={13} className="shrink-0" color={folder.color} />
                          <span className="truncate">{item.title}</span>
                        </li>
                      )
                    })}
                    {inside.length === 0 && <li className="text-sm text-slate-400">Nothing in here yet.</li>}
                  </ul>
                </div>
              </Link>
            ) : (
              <Link to={`/collections/${folder.id}`} className={`${card} flex items-center gap-3 p-3`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${folder.color}26` }}>
                  <Folder size={22} color={folder.color} fill={folder.color} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold text-slate-900 dark:text-slate-100">{folder.name}</span>
                  <span className="block truncate text-xs text-slate-400">{summary}</span>
                </span>
              </Link>
            )}
          </li>
        )
        })}
        {(showAddCard || (adding && !overlayForm)) && (
          <li>
            {adding ? (
            form
          ) : large ? (
            <button type="button" onClick={() => setAdding(true)} className={`${dashed} h-full min-h-56 flex-col gap-3`}>
              <FolderPlus size={34} />
              New folder
            </button>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className={`${dashed} h-[4.375rem] gap-2 text-sm`}>
              <Plus size={16} /> New subfolder
            </button>
          )}
          </li>
        )}
      </ul>
    </>
  )
}

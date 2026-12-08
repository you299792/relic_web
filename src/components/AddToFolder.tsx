import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FileText, Folder, Link as LinkIcon, Paperclip, Search, X } from 'lucide-react'
import { moveItems } from '../data/api'
import { useLibrary } from '../data/library'
import type { Collection } from '../types/models'
import { searchItems } from '../utils/search'
import { activeCollections } from '../utils/trash'
import { isShown } from '../utils/hidden'

const TYPES = {
  link: { icon: LinkIcon, tint: 'bg-indigo-500/15 text-indigo-500' },
  note: { icon: FileText, tint: 'bg-amber-500/15 text-amber-500' },
  file: { icon: Paperclip, tint: 'bg-emerald-500/15 text-emerald-500' },
}

const count = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`

/** Puts items that are already saved into `folder`. An item has one folder, so one from elsewhere is moved. */
export default function AddToFolder({ folder, onClose }: { folder: Collection; onClose: () => void }) {
  const { items, collections, reload } = useLibrary()
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    // After opening: before that the box can't take the cursor, and it would land on the close button
    search.current!.focus()
    return () => element.close()
  }, [])

  // A deleted folder isn't in this list, so its items count as having none
  const folders = new Map(activeCollections(collections).map((c) => [c.id, c]))
  const folderNames = new Map([...folders].map(([id, c]) => [id, c.name]))
  const choosable = items.filter((i) => isShown(i) && i.collectionId !== folder.id)
  const shown = searchItems(choosable, query, 'All', folderNames)
  // Ticks stay while searching for something else
  const picked = choosable.filter((i) => chosen.has(i.id))
  const moving = picked.filter((i) => i.collectionId && folders.has(i.collectionId)).length

  const toggle = (id: string) => {
    const next = new Set(chosen)
    if (!next.delete(id)) next.add(id)
    setChosen(next)
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (picked.length === 0) return
    setBusy(true)
    setFailed(false)
    try {
      await moveItems(picked.map((i) => i.id), folder.id)
      await reload()
      onClose()
    } catch (err) {
      console.error('Failed to add items to the folder:', err)
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="add-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A press on the dimmed background
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/60"
    >
      <form onSubmit={add} className="flex h-[min(36rem,calc(100vh-4rem))] flex-col">
        <div className="px-5 pt-5">
          <div className="flex items-start gap-3">
            <Folder size={28} color={folder.color} fill={folder.color} className="shrink-0" />
            <h2 id="add-title" className="min-w-0 flex-1 text-lg leading-7 font-extrabold break-words text-slate-900 dark:text-slate-50">
              Add to {folder.name}
            </h2>
            <button type="button" aria-label="Close" onClick={onClose} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X size={18} />
            </button>
          </div>
          <label className="mt-4 flex items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/20">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              ref={search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter here searches; it mustn't add what is ticked
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              placeholder="Search your items"
              aria-label="Search your items"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        <ul className="mt-3 min-h-0 flex-1 overflow-y-auto px-2">
          {shown.map((item) => {
            const { icon: Icon, tint } = TYPES[item.category] ?? TYPES.note
            const from = item.collectionId ? folders.get(item.collectionId) : undefined
            return (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 has-checked:bg-indigo-500/10">
                  <input type="checkbox" checked={chosen.has(item.id)} onChange={() => toggle(item.id)} className="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600" />
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.title}</span>
                    <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
                      {from ? (
                        <>
                          <Folder size={11} className="shrink-0" color={from.color} fill={from.color} />
                          <span className="truncate">In {from.name}</span>
                        </>
                      ) : (
                        'No folder'
                      )}
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
          {shown.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-slate-400">
              {choosable.length === 0 ? 'Everything you’ve saved is already in this folder.' : `Nothing matches “${query.trim()}”.`}
            </li>
          )}
        </ul>

        <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-4">
          {failed && <p role="alert" className="mb-2 text-sm text-red-500">Couldn’t add them. Check your connection and try again.</p>}
          {moving > 0 && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {count(moving)} will move here from {moving === 1 ? 'another folder' : 'other folders'}.
            </p>
          )}
          <div className="flex items-center justify-end gap-2 text-sm font-bold">
            <button type="button" onClick={onClose} className="cursor-pointer rounded-xl px-4 py-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || picked.length === 0}
              className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-white hover:bg-indigo-700 disabled:cursor-default disabled:opacity-40"
            >
              {busy ? 'Adding…' : picked.length === 0 ? 'Add items' : `Add ${count(picked.length)}`}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  )
}

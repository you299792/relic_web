import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { FileText, Link as LinkIcon, Paperclip, Search, Waypoints, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { addLink } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { searchItems } from '../utils/search'
import { activeCollections, isDeleted } from '../utils/trash'

const TYPES = {
  link: { label: 'Link', icon: LinkIcon, tint: 'bg-indigo-500/15 text-indigo-500' },
  note: { label: 'Note', icon: FileText, tint: 'bg-amber-500/15 text-amber-500' },
  file: { label: 'File', icon: Paperclip, tint: 'bg-emerald-500/15 text-emerald-500' },
}

const count = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`

/** Relates several saved items to `item` at once. */
export default function RelateItems({ item, onClose }: { item: RelicItem; onClose: () => void }) {
  const { user } = useAuth()
  const { items, links, collections, reload } = useLibrary()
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

  const related = new Set(
    links.flatMap((l) => (l.fromId === item.id ? [l.toId] : l.toId === item.id ? [l.fromId] : [])),
  )
  const folderNames = new Map(activeCollections(collections).map((c) => [c.id, c.name]))
  const choosable = items.filter((i) => !isDeleted(i) && i.id !== item.id && !related.has(i.id))
  const shown = searchItems(choosable, query, 'All', folderNames)
  // Ticks stay while searching for something else
  const picked = choosable.filter((i) => chosen.has(i.id))

  const toggle = (id: string) => {
    const next = new Set(chosen)
    if (!next.delete(id)) next.add(id)
    setChosen(next)
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || picked.length === 0) return
    setBusy(true)
    setFailed(false)
    // One at a time each, so a pair already related elsewhere doesn't stop the rest
    const results = await Promise.allSettled(picked.map((other) => addLink(user.id, item.id, other.id)))
    await reload()
    const problem = results.find((r) => r.status === 'rejected')
    if (!problem) return onClose()
    // Those that worked are now off the list; the rest stay ticked to try again
    console.error('Failed to relate items:', problem.reason)
    setFailed(true)
    setBusy(false)
  }

  // At the end of the page, so nothing around the button can clip it or catch its clicks
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby="relate-title"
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
            <Waypoints size={26} className="shrink-0 text-pink-500" />
            <div className="min-w-0 flex-1">
              <h2 id="relate-title" className="text-lg leading-7 font-extrabold text-slate-900 dark:text-slate-50">
                Add related items
              </h2>
              <p className="truncate text-xs font-medium text-slate-400">to {item.title}</p>
            </div>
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
          {shown.map((other) => {
            const { label, icon: Icon, tint } = TYPES[other.category] ?? TYPES.note
            return (
              <li key={other.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 has-checked:bg-indigo-500/10">
                  <input type="checkbox" checked={chosen.has(other.id)} onChange={() => toggle(other.id)} className="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600" />
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{other.title}</span>
                    <span className="block truncate text-xs font-medium text-slate-400">{other.source || label}</span>
                  </span>
                </label>
              </li>
            )
          })}
          {shown.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-slate-400">
              {choosable.length === 0 ? 'There’s nothing else to relate yet.' : `Nothing matches “${query.trim()}”.`}
            </li>
          )}
        </ul>

        <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-4">
          {failed && <p role="alert" className="mb-2 text-sm text-red-500">Couldn’t add them all. Check your connection and try again.</p>}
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
    </dialog>,
    document.body,
  )
}

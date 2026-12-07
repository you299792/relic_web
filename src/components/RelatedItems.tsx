import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { addLink, removeLinks } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { searchItems } from '../utils/search'
import { activeCollections, isDeleted } from '../utils/trash'

export default function RelatedItems({ item }: { item: RelicItem }) {
  const { user } = useAuth()
  const { items, links, collections, reload } = useLibrary()
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [failed, setFailed] = useState(false)

  const connecting = (otherId: string) =>
    links.filter((l) => (l.fromId === item.id && l.toId === otherId) || (l.toId === item.id && l.fromId === otherId))
  const live = items.filter((i) => !isDeleted(i) && i.id !== item.id)
  const related = live.filter((i) => connecting(i.id).length > 0)
  const folderNames = new Map(activeCollections(collections).map((c) => [c.id, c.name]))
  const choices = searchItems(live.filter((i) => connecting(i.id).length === 0), query, 'All', folderNames).slice(0, 8)

  const change = async (action: () => Promise<void>) => {
    setFailed(false)
    try {
      await action()
    } catch (err) {
      console.error('Failed to change related items:', err)
      setFailed(true)
    }
    await reload()
  }

  return (
    <section className="mt-10 max-w-xl">
      <h2 className="mb-3 text-[11px] font-extrabold tracking-widest uppercase text-slate-500">Related items</h2>
      <ul className="space-y-2">
        {related.map((other) => (
          <li key={other.id} className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
            <Link to={`/items/${other.id}`} className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800 dark:text-slate-100">
              {other.title}
            </Link>
            <button
              type="button"
              aria-label={`Remove relation to ${other.title}`}
              onClick={() => void change(() => removeLinks(connecting(other.id).map((l) => l.id)))}
              className="cursor-pointer text-slate-400 hover:text-red-500"
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
      {failed && <p role="alert" className="mt-2 text-sm text-red-500">That didn’t work. Try again.</p>}

      {adding ? (
        <div className="mt-3">
          <input
            autoFocus
            aria-label="Find an item to relate"
            placeholder="Find an item to relate"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-600"
          />
          <ul className="mt-2">
            {choices.map((other) => (
              <li key={other.id}>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false)
                    setQuery('')
                    if (user) void change(() => addLink(user.id, item.id, other.id))
                  }}
                  className="w-full cursor-pointer truncate rounded-lg px-4 py-2 text-left text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {other.title}
                </button>
              </li>
            ))}
          </ul>
          {choices.length === 0 && <p className="px-4 text-sm text-slate-400">Nothing to add.</p>}
          <button type="button" onClick={() => setAdding(false)} className="mt-2 cursor-pointer px-4 text-sm font-bold text-slate-500">
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-400"
        >
          <Plus size={15} /> Add related item
        </button>
      )}
    </section>
  )
}

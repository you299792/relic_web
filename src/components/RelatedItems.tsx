import { useState } from 'react'
import { FileText, Link as LinkIcon, Paperclip, Plus, Waypoints, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_COLORS } from './Graph'
import RelateItems from './RelateItems'
import { removeLinks } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { isDeleted } from '../utils/trash'

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }

export default function RelatedItems({ item }: { item: RelicItem }) {
  const { items, links, reload } = useLibrary()
  const [adding, setAdding] = useState(false)
  const [failed, setFailed] = useState(false)

  const connecting = (otherId: string) =>
    links.filter((l) => (l.fromId === item.id && l.toId === otherId) || (l.toId === item.id && l.fromId === otherId))
  const live = items.filter((i) => !isDeleted(i) && i.id !== item.id)
  const related = live.filter((i) => connecting(i.id).length > 0)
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

  const badge = (other: RelicItem) => {
    const Icon = ICONS[other.category] ?? FileText
    const color = CATEGORY_COLORS[other.category]
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color}26`, color }}>
        <Icon size={16} />
      </span>
    )
  }

  return (
    <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-50">
          <Waypoints size={17} className="text-pink-500" /> Related items
          <span className="text-sm font-semibold text-slate-400">{related.length}</span>
        </h2>
      </div>

      {failed && <p role="alert" className="mt-3 text-sm text-red-500">That didn’t work. Try again.</p>}

      {related.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {related.map((other) => (
            <li key={other.id} className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 pr-3 hover:border-indigo-500">
              <Link to={`/items/${other.id}`} className="flex min-w-0 flex-1 items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
                {badge(other)}
                <span className="min-w-0 truncate">{other.title}</span>
              </Link>
              <button
                type="button"
                aria-label={`Remove relation to ${other.title}`}
                title="Remove relation"
                onClick={() => void change(() => removeLinks(connecting(other.id).map((l) => l.id)))}
                className="shrink-0 cursor-pointer text-slate-400 hover:text-red-500"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-400">Nothing related yet. Linked items show up on the Relations map.</p>
      )}
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:border-indigo-500"
      >
        <Plus size={15} /> Add related items
      </button>
      {adding && <RelateItems item={item} onClose={() => setAdding(false)} />}
    </section>
  )
}

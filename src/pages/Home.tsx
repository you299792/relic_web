import { FileText, Link as LinkIcon, Paperclip, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { isDeleted } from '../utils/trash'

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }

function ItemCard({ item }: { item: RelicItem }) {
  const Icon = ICONS[item.category] ?? FileText

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500">
      <Link to={`/items/${item.id}`} className="block">
      {item.image && <img src={item.image} alt="" referrerPolicy="no-referrer" className="h-36 w-full object-cover" />}
      <div className="p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
          <Icon size={13} />
          <span className="truncate">{item.source ?? item.category}</span>
          <span className="ml-auto shrink-0">{item.savedAt}</span>
        </p>
        <h2 className="mt-2 break-words font-bold text-slate-900 dark:text-slate-100">
          {item.title}
        </h2>
        {item.note && <p className="mt-1 line-clamp-3 break-words text-sm text-slate-500 dark:text-slate-400">{item.note}</p>}
        {item.tags.length > 0 && (
          <p className="mt-3 break-words text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {item.tags.map((tag) => `#${tag}`).join('  ')}
          </p>
        )}
      </div>
      </Link>
    </li>
  )
}

export default function Home() {
  const { items, loading, error, reload } = useLibrary()
  const active = items.filter((item) => !isDeleted(item))

  return (
    <Page title="Home" subtitle="Your saved links, notes and files.">
      <Link
        to="/items/new"
        className="mb-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
      >
        <Plus size={16} /> New item
      </Link>
      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}{' '}
          <button type="button" onClick={() => void reload()} className="cursor-pointer font-bold underline">
            Try again
          </button>
        </p>
      )}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : active.length === 0 ? (
        !error && <p className="text-sm text-slate-400">Nothing saved yet.</p>
      ) : (
        <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </Page>
  )
}

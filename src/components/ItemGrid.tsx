import { FileText, Link as LinkIcon, Paperclip } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSignedUrl } from '../data/files'
import type { RelicItem } from '../types/models'

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }

function ItemCard({ item }: { item: RelicItem }) {
  const Icon = ICONS[item.category] ?? FileText
  // A link's preview is on the web; a picked thumbnail or a picture file is in the account
  const stored = useSignedUrl(item.image ? null : (item.thumbnailPath ?? (item.type === 'image' ? item.filePath : null)))
  const picture = item.image || stored

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500">
      <Link to={`/items/${item.id}`} className="block">
      {picture && <img src={picture} alt="" referrerPolicy="no-referrer" className="h-36 w-full object-cover" />}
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

export default function ItemGrid({ items, empty }: { items: RelicItem[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-slate-400">{empty}</p>
  return (
    <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </ul>
  )
}

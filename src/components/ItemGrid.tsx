import { FileText, Link as LinkIcon, Paperclip } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSignedUrl } from '../data/files'
import type { RelicItem } from '../types/models'
import { formatBytes, getAttachments } from '../utils/attachments'
import Empty from './Empty'

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }
const ICON_COLORS = { link: 'text-indigo-500', note: 'text-amber-500', file: 'text-emerald-500' }

/** "report.pdf" gives "PDF". */
const extension = (name?: string | null) => /\.([a-z0-9]{1,5})$/i.exec(name ?? '')?.[1].toUpperCase() ?? 'FILE'

/** Up to four of an item's pictures; the last says how many more there are. */
const COLLAGE = 4

function CollageTile({ path, className, more }: { path: string; className: string; more: number }) {
  const url = useSignedUrl(path)
  return (
    <div className={`relative overflow-hidden bg-slate-200 dark:bg-slate-800 ${className}`}>
      {url && <img src={url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {more > 0 && <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-xl font-extrabold text-white">+{more}</span>}
    </div>
  )
}

function Collage({ paths }: { paths: string[] }) {
  const shown = paths.slice(0, COLLAGE)
  const three = shown.length === 3
  return (
    <div className={`grid h-44 grid-cols-2 gap-0.5 ${shown.length > 2 ? 'grid-rows-2' : ''}`}>
      {shown.map((path, index) => (
        <CollageTile
          key={path}
          path={path}
          className={three && index === 0 ? 'row-span-2' : ''}
          more={index === COLLAGE - 1 ? paths.length - COLLAGE : 0}
        />
      ))}
    </div>
  )
}

export function ItemCard({ item }: { item: RelicItem }) {
  const Icon = ICONS[item.category] ?? FileText
  // A link's preview is on the web; a picked thumbnail or a picture file is in the account
  const stored = useSignedUrl(item.image ? null : (item.thumbnailPath ?? (item.type === 'image' ? item.filePath : null)))
  const picture = item.image || stored
  const files = item.category === 'file' ? getAttachments(item) : []
  const note = item.category === 'note'
  // A cover chosen for the item wins over a collage of its files
  const photos =
    item.image || item.thumbnailPath
      ? []
      : files.filter((f) => f.mimeType?.startsWith('image/') && f.path).map((f) => f.path!)

  return (
    <li
      className={`mb-4 break-inside-avoid overflow-hidden rounded-2xl border transition hover:border-indigo-500 hover:shadow-lg ${
        note
          ? 'border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/10'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
      }`}
    >
      <Link to={`/items/${item.id}`} className="block">
        {photos.length > 1 ? (
          <Collage paths={photos} />
        ) : picture ? (
          <img src={picture} alt="" referrerPolicy="no-referrer" className="max-h-72 min-h-28 w-full object-cover" />
        ) : (
          files.length > 0 && (
            <div className="flex h-28 items-center justify-center bg-emerald-50 dark:bg-emerald-950/60">
              <span className="rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-extrabold text-emerald-950">
                {extension(files[0].name)}
              </span>
            </div>
          )
        )}
        <div className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Icon size={13} className={ICON_COLORS[item.category]} />
            <span className="truncate">{item.source ?? item.category}</span>
            <span className="ml-auto shrink-0">{item.savedAt}</span>
          </p>
          <h2 className="mt-2 break-words font-bold leading-snug text-slate-900 dark:text-slate-100">{item.title}</h2>
          {item.note && (
            <p className={`mt-1.5 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400 ${note ? 'line-clamp-6' : 'line-clamp-3'}`}>
              {item.note}
            </p>
          )}
          {files.length > 0 && (
            <p className="mt-1.5 break-words text-xs text-slate-500 dark:text-slate-400">
              {files[0].name}
              {files.length > 1 ? ` and ${files.length - 1} more` : files[0].size ? `, ${formatBytes(files[0].size)}` : ''}
            </p>
          )}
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
  if (items.length === 0) return empty ? <Empty>{empty}</Empty> : null
  // Columns, so cards of different heights sit closely together
  return (
    <ul className="columns-[15rem] gap-4">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </ul>
  )
}

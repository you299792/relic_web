import { useState } from 'react'
import { Check, Copy, ExternalLink, EyeOff, FileText, Folder, Link as LinkIcon, Paperclip, Waypoints } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSignedUrl } from '../data/files'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { formatBytes, getAttachments } from '../utils/attachments'
import { activeCollections, isDeleted } from '../utils/trash'
import { toWebUrl } from '../utils/url'
import Empty from './Empty'
import ItemMenu from './ItemMenu'
import ItemSelectionControls from './ItemSelectionControls'

/** What sets the three kinds of card apart. */
const TYPES = {
  link: {
    icon: LinkIcon,
    label: 'Link',
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    card: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 hover:shadow-indigo-500/20',
  },
  note: {
    icon: FileText,
    label: 'Note',
    badge: 'bg-amber-500/20 text-amber-700 dark:text-amber-300',
    card: 'border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/10 hover:border-amber-400 hover:shadow-amber-500/25',
  },
  file: {
    icon: Paperclip,
    label: 'File',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    card: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 hover:shadow-emerald-500/20',
  },
}

/** "report.pdf" gives "PDF". */
const extension = (name?: string | null) => /\.([a-z0-9]{1,5})$/i.exec(name ?? '')?.[1].toUpperCase() ?? 'FILE'

/** Up to four of an item's pictures; the last says how many more there are. */
const COLLAGE = 4

/** How many tags a card names before counting the rest. */
const TAGS = 3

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

/** For a link with no preview picture: the site's initial. Nothing is fetched from anywhere. */
function Cover({ site }: { site: string }) {
  const initial = /[\p{L}\p{N}]/u.exec(site.replace(/^(https?:\/\/)?(www\.)?/i, ''))?.[0]
  return (
    <div aria-hidden="true" className="relative flex h-28 items-center justify-center overflow-hidden bg-linear-to-br from-indigo-500 to-violet-600">
      <span className="absolute -top-10 -left-8 h-28 w-28 rounded-full border-[18px] border-white/10" />
      <span className="absolute -right-6 -bottom-12 h-32 w-32 rounded-full border-[18px] border-white/10" />
      <span className="relative flex h-14 w-14 -rotate-6 items-center justify-center rounded-2xl bg-white text-2xl font-extrabold text-indigo-600 uppercase shadow-xl shadow-indigo-950/30">
        {initial ?? <LinkIcon size={22} />}
      </span>
    </div>
  )
}

const action =
  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-600 dark:text-slate-200 shadow-md shadow-slate-950/20 hover:bg-indigo-600 hover:text-white'

/** Open, copy and more without going into the item. Shown on hover, and always on touch screens. */
function QuickActions({ item, href, text, label }: { item: RelicItem; href: string | null; text: string | null; label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text!)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.warn('Could not copy:', err)
    }
  }
  return (
    <div
      className={`absolute top-2 right-2 z-10 flex gap-1.5 transition group-hover:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100 ${copied ? '' : 'opacity-0'}`}
    >
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Open link" title="Open link" className={action}>
          <ExternalLink size={15} />
        </a>
      )}
      {text && (
        <button type="button" onClick={() => void copy()} aria-label={copied ? 'Copied' : label} title={copied ? 'Copied' : label} className={action}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      )}
      <ItemMenu item={item} className={action} />
    </div>
  )
}

export type Layout = 'grid' | 'list'

/** In a list the picture stands beside the words, and takes their height. */
const SIDE = 'shrink-0 sm:relative sm:w-48 sm:min-h-36 sm:*:absolute sm:*:inset-0 sm:*:h-full sm:*:max-h-none sm:*:w-full'

export function ItemCard({
  item,
  layout = 'grid',
  controls = true,
  selected = false,
  onToggleSelection,
}: {
  item: RelicItem
  layout?: Layout
  controls?: boolean
  selected?: boolean
  onToggleSelection?: () => void
}) {
  const { items, collections, links } = useLibrary()
  const type = TYPES[item.category] ?? TYPES.note
  const Icon = type.icon
  // A link's preview is on the web; a picked thumbnail or a picture file is in the account
  const stored = useSignedUrl(item.image ? null : (item.thumbnailPath ?? (item.type === 'image' ? item.filePath : null)))
  // A picture that won't load is treated as none
  const [broken, setBroken] = useState<string | null>(null)
  const source = item.image || stored
  const picture = source && source !== broken ? source : null
  const files = item.category === 'file' ? getAttachments(item) : []
  const note = item.category === 'note'
  // A cover chosen for the item wins over a collage of its files
  const photos =
    item.image || item.thumbnailPath
      ? []
      : files.filter((f) => f.mimeType?.startsWith('image/') && f.path).map((f) => f.path!)

  const href = item.category === 'link' && item.url ? toWebUrl(item.url) : null
  const folder = activeCollections(collections).find((c) => c.id === item.collectionId)
  // Counted once however many times two items were joined, and not for deleted ones
  const live = new Set(items.filter((i) => !isDeleted(i)).map((i) => i.id))
  const related = new Set(
    links
      .flatMap((l) => (l.fromId === item.id ? [l.toId] : l.toId === item.id ? [l.fromId] : []))
      .filter((id) => id !== item.id && live.has(id)),
  ).size

  const list = layout === 'list'
  const media =
    photos.length > 1 ? (
      <Collage paths={photos} />
    ) : picture ? (
      <img src={picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(picture)} className="max-h-72 min-h-28 w-full object-cover" />
    ) : item.category === 'link' ? (
      <Cover site={item.source ?? item.url ?? ''} />
    ) : files.length > 0 ? (
      <div className="flex h-28 items-center justify-center bg-emerald-50 dark:bg-emerald-950/60">
        <span className="rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-extrabold text-emerald-950">{extension(files[0].name)}</span>
      </div>
    ) : null
  const copyable = href ?? (note ? item.note || null : null)
  // With no picture, the buttons would sit over the date
  const room = list || media || !controls ? '' : copyable ? 'pr-[4.5rem]' : 'pr-10'

  return (
    <li
      onClickCapture={
        onToggleSelection
          ? (event) => {
              if (event.target instanceof Element && event.target.closest('[data-item-details-link]')) event.preventDefault()
            }
          : undefined
      }
      onClick={
        onToggleSelection
          ? (event) => {
              const target = event.target
              if (target instanceof Element && target.closest('button, a, input, select') && !target.closest('[data-item-details-link]')) return
              onToggleSelection()
            }
          : undefined
      }
      className={`${list ? 'sm:flex' : ''} group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 hover:shadow-xl has-[h2_a:focus-visible]:ring-4 has-[h2_a:focus-visible]:ring-indigo-500/40 has-aria-expanded:ring-4 has-aria-expanded:ring-indigo-500/40 ${type.card} ${selected ? 'border-indigo-500 ring-2 ring-indigo-500/50' : ''}`}
    >
      {onToggleSelection && (
        <button
          type="button"
          aria-label={`${selected ? 'Deselect' : 'Select'} ${item.title}`}
          aria-pressed={selected}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onToggleSelection()
          }}
          className={`absolute top-2 left-2 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-md transition ${
            selected
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-300 dark:border-slate-600 bg-white/95 dark:bg-slate-800/95 text-slate-500 hover:border-indigo-500 hover:text-indigo-500'
          }`}
        >
          {selected && <Check size={17} />}
        </button>
      )}
      {media && (list ? <div className={SIDE}>{media}</div> : media)}
      <div className="min-w-0 flex-1 p-4">
        <p className={`flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 ${room}`}>
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${type.badge}`}>
            <Icon size={11} /> {type.label}
          </span>
          {item.category === 'link' && <span className="truncate">{item.source}</span>}
          <span className={`shrink-0 ${list ? '' : 'ml-auto'}`}>{item.savedAt}</span>
        </p>
        <h2 className="mt-2.5 break-words font-bold leading-snug text-slate-900 dark:text-slate-100">
          {/* Stretched over the whole card; the other controls sit above it */}
          <Link to={`/items/${item.id}`} data-item-details-link className="outline-none after:absolute after:inset-0">
            {item.title}
          </Link>
        </h2>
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
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.slice(0, TAGS).map((tag) => (
              <li key={tag} className="min-w-0">
                <Link
                  to={`/tags?tag=${encodeURIComponent(tag)}`}
                  className="relative z-10 block truncate rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white"
                >
                  #{tag}
                </Link>
              </li>
            ))}
            {item.tags.length > TAGS && <li className="py-0.5 text-xs font-semibold text-slate-400">+{item.tags.length - TAGS}</li>}
          </ul>
        )}
        {item.hiddenAt && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <EyeOff size={13} /> Hidden
          </p>
        )}
        {(folder || related > 0) && (
          <div className="mt-3 flex items-center gap-3 border-t border-slate-900/5 dark:border-white/10 pt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {folder && (
              <Link to={`/collections/${folder.id}`} className="relative z-10 flex min-w-0 items-center gap-1.5 hover:text-indigo-500">
                <Folder size={13} className="shrink-0" color={folder.color} fill={folder.color} />
                <span className="truncate">{folder.name}</span>
              </Link>
            )}
            {related > 0 && (
              <span className="ml-auto flex shrink-0 items-center gap-1 text-pink-500" title={`Related to ${related} ${related === 1 ? 'item' : 'items'}`}>
                <Waypoints size={13} /> {related}
              </span>
            )}
          </div>
        )}
      </div>
      {controls && <QuickActions item={item} href={href} text={copyable} label={note ? 'Copy note' : 'Copy link'} />}
    </li>
  )
}

function ItemGridContents({ items, empty, layout = 'grid' }: { items: RelicItem[]; empty: string; layout?: Layout }) {
  const [selecting, setSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [selectionBusy, setSelectionBusy] = useState(false)

  const toggleItem = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelection = () => {
    setSelecting((current) => !current)
    setSelectedIds(new Set())
  }

  const selectAll = () => setSelectedIds((current) => current.size === items.length ? new Set() : new Set(items.map((item) => item.id)))
  const clearSelection = () => setSelectedIds(new Set())

  if (items.length === 0) return empty ? <Empty>{empty}</Empty> : null
  // Columns, so cards of different heights sit closely together
  return (
    <>
      <ItemSelectionControls
        items={items}
        selectedIds={selectedIds}
        selecting={selecting}
        onBusyChange={setSelectionBusy}
        onToggleSelection={toggleSelection}
        onSelectAll={selectAll}
        onClear={clearSelection}
      />
      <ul className={layout === 'list' ? 'mx-auto max-w-4xl pt-0.5' : 'columns-[15rem] gap-4 pt-0.5'}>
        {items.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            layout={layout}
            selected={selectedIds.has(item.id)}
            onToggleSelection={selecting && !selectionBusy ? () => toggleItem(item.id) : undefined}
          />
        ))}
      </ul>
    </>
  )
}

export default function ItemGrid(props: { items: RelicItem[]; empty: string; layout?: Layout }) {
  const key = props.items.map((item) => item.id).sort().join(',')
  return <ItemGridContents key={key} {...props} />
}

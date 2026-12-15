import type { ReactNode } from 'react'
import { FileText, Folder, Inbox, Link as LinkIcon, Paperclip, Plus, Waypoints, type LucideIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Empty from '../components/Empty'
import ItemGrid from '../components/ItemGrid'
import SortAndView, { useSortAndView } from '../components/SortAndView'
import { useLibrary } from '../data/library'
import type { ItemCategory, RelicItem } from '../types/models'
import { getAttachments } from '../utils/attachments'
import { buildGraph } from '../utils/graph'
import { isShown } from '../utils/hidden'
import { popularTags, searchItems } from '../utils/search'
import { sortItems } from '../utils/sort'
import { activeCollections, isDeleted } from '../utils/trash'

const holds = (item: RelicItem, kind: string) => getAttachments(item).some((f) => f.mimeType?.startsWith(kind))
const isVideo = (item: RelicItem) => item.type === 'video' || (item.category === 'file' && holds(item, 'video/'))

const FILTERS: { key: string | null; label: string; keep: (item: RelicItem) => boolean }[] = [
  { key: null, label: 'All', keep: () => true },
  { key: 'link', label: 'Links', keep: (i) => i.category === 'link' },
  { key: 'note', label: 'Notes', keep: (i) => i.category === 'note' },
  { key: 'file', label: 'Files', keep: (i) => i.category === 'file' },
  // As in the app, a link with a preview picture counts as one with an image
  { key: 'image', label: 'Images', keep: (i) => !isVideo(i) && (i.type === 'image' || !!i.image || (i.category === 'file' && holds(i, 'image/'))) },
  { key: 'video', label: 'Videos', keep: isVideo },
]

const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'

function Stat({ to, icon: Icon, tint, count, label }: { to: string; icon: LucideIcon; tint: string; count: number; label: string }) {
  return (
    <Link to={to} className={`${panel} flex items-center gap-3.5 px-4 py-3.5 hover:border-indigo-500`}>
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} />
      </span>
      <span>
        <span className="block text-2xl font-bold text-slate-900 dark:text-slate-50">{count}</span>
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </span>
    </Link>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${panel} p-4`}>
      <h2 className="mb-2 text-sm font-bold text-slate-900 dark:text-slate-50">{title}</h2>
      {children}
    </section>
  )
}

export default function Home() {
  const { items, collections, links, loading, error, reload } = useLibrary()
  const [params] = useSearchParams()
  const active = FILTERS.find((f) => f.key && f.key === params.get('type')) ?? FILTERS[0]
  const filter = active.key
  const query = params.get('q') ?? ''
  const controls = useSortAndView()

  const live = items.filter((item) => !isDeleted(item))
  const shown = items.filter(isShown)
  const count = (category: ItemCategory) => shown.filter((item) => item.category === category).length
  const activeFolders = activeCollections(collections)
  const folderNames = new Map(activeFolders.map((f) => [f.id, f.name]))
  const folders = activeFolders
    .filter((f) => !f.parentId)
    .sort((a, b) => a.name.localeCompare(b.name))
  const tags = popularTags(shown, 12)
  const hasSide = folders.length > 0 || tags.length > 0
  const filtered = shown.filter(active.keep)
  const visible = query.trim()
    ? searchItems(filtered, query, 'All', folderNames)
    : sortItems(filtered, controls.sort)

  const filterHref = (key: string | null) => {
    const next = new URLSearchParams()
    if (key) next.set('type', key)
    if (query.trim()) next.set('q', query)
    const s = next.toString()
    return s ? `/?${s}` : '/'
  }

  return (
    <>
      <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Home</h1>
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
      ) : live.length === 0 ? (
        !error && (
          <Empty
            icon={Inbox}
            action={
              <Link to="/items/new" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
                <Plus size={16} /> Save your first item
              </Link>
            }
          >
            Your archive is empty. Save a link, write a note or upload a file.
          </Empty>
        )
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat to="/?type=link" icon={LinkIcon} tint="bg-indigo-500/15 text-indigo-500" count={count('link')} label="Links" />
            <Stat to="/?type=note" icon={FileText} tint="bg-amber-500/15 text-amber-500" count={count('note')} label="Notes" />
            <Stat to="/?type=file" icon={Paperclip} tint="bg-emerald-500/15 text-emerald-500" count={count('file')} label="Files" />
            <Stat to="/relations" icon={Waypoints} tint="bg-pink-500/15 text-pink-500" count={buildGraph(live, links).edges.length} label="Relations" />
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {FILTERS.map(({ key, label }) => (
                  <Link
                    key={label}
                    to={filterHref(key)}
                    replace
                    aria-current={filter === key ? 'true' : undefined}
                    className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                      filter === key
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </Link>
                ))}
                <SortAndView {...controls} />
              </div>
              <ItemGrid
                items={visible}
                layout={controls.view}
                empty={
                  query.trim()
                    ? `No items match “${query.trim()}”.`
                    : shown.length
                      ? 'Nothing of this kind yet.'
                      : 'Everything here is hidden. Open “Hidden” in the sidebar to bring items back.'
                }
              />
            </div>

            {hasSide && (
              <aside className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-60 lg:shrink-0 lg:overflow-y-auto">
                {folders.length > 0 && (
                  <Panel title="Folders">
                    {folders.slice(0, 8).map((folder) => (
                      <Link
                        key={folder.id}
                        to={`/collections/${folder.id}`}
                        className="flex items-center gap-2.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-indigo-500"
                      >
                        <Folder size={17} className="shrink-0" color={folder.color} />
                        <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                        <span className="text-xs font-medium text-slate-400">
                          {shown.filter((i) => i.collectionId === folder.id).length}
                        </span>
                      </Link>
                    ))}
                  </Panel>
                )}
                {tags.length > 0 && (
                  <Panel title="Popular tags">
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Link
                          key={tag}
                          to={`/tags?tag=${encodeURIComponent(tag)}`}
                          className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                        >
                          #{tag}
                        </Link>
                      ))}
                    </div>
                  </Panel>
                )}
              </aside>
            )}
          </div>
        </>
      )}
    </>
  )
}

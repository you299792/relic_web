import { useState, type ReactNode } from 'react'
import { ArrowUpDown, FileText, Folder, Inbox, LayoutGrid, Link as LinkIcon, List, Paperclip, Plus, Waypoints, type LucideIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Empty from '../components/Empty'
import ItemGrid, { type Layout } from '../components/ItemGrid'
import { useLibrary } from '../data/library'
import type { ItemCategory, RelicItem } from '../types/models'
import { getAttachments } from '../utils/attachments'
import { buildGraph } from '../utils/graph'
import { popularTags } from '../utils/search'
import { SORT_OPTIONS, sortItems, type SortKey } from '../utils/sort'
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

const SORT = 'relic:sort'
const VIEW = 'relic:view'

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
  // Both are remembered in this browser
  const [sort, setSort] = useState<SortKey>(() => SORT_OPTIONS.find((o) => o.key === localStorage.getItem(SORT))?.key ?? 'newest')
  const [view, setView] = useState<Layout>(() => (localStorage.getItem(VIEW) === 'list' ? 'list' : 'grid'))
  const sortBy = (key: SortKey) => {
    localStorage.setItem(SORT, key)
    setSort(key)
  }
  const show = (layout: Layout) => {
    localStorage.setItem(VIEW, layout)
    setView(layout)
  }

  const live = items.filter((item) => !isDeleted(item))
  const count = (category: ItemCategory) => live.filter((item) => item.category === category).length
  const folders = activeCollections(collections)
    .filter((f) => !f.parentId)
    .sort((a, b) => a.name.localeCompare(b.name))
  const tags = popularTags(live, 12)
  const hasSide = folders.length > 0 || tags.length > 0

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
                    to={key ? `/?type=${key}` : '/'}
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
                <div className="ml-auto flex items-center gap-2">
                  <label
                    className={`flex items-center gap-2 rounded-full border pl-3.5 text-sm font-semibold focus-within:ring-4 focus-within:ring-indigo-500/20 ${
                      sort === 'newest' ? 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300' : 'border-indigo-500 text-indigo-600 dark:text-indigo-300'
                    }`}
                  >
                    <ArrowUpDown size={15} className="shrink-0" />
                    <select
                      aria-label="Sort by"
                      value={sort}
                      onChange={(e) => sortBy(e.target.value as SortKey)}
                      className="cursor-pointer rounded-full bg-transparent py-1.5 pr-2 outline-none"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.key} value={option.key} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex rounded-full border border-slate-200 dark:border-slate-800 p-0.5">
                    {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([key, Icon, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-label={label}
                        title={label}
                        aria-pressed={view === key}
                        onClick={() => show(key)}
                        className={`cursor-pointer rounded-full p-1.5 ${view === key ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
                      >
                        <Icon size={16} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <ItemGrid items={sortItems(live.filter(active.keep), sort)} layout={view} empty="Nothing of this kind yet." />
            </div>

            {hasSide && (
              <aside className="space-y-4 lg:w-60 lg:shrink-0">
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
                          {live.filter((i) => i.collectionId === folder.id).length}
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

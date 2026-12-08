import { useMemo, useState } from 'react'
import {
  ArrowRight, Boxes, CircleDashed, FileText, Link as LinkIcon, Network, Paperclip, Plus, RotateCcw, Search, Waypoints, X, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Graph, { CATEGORY_COLORS } from '../components/Graph'
import Page from '../components/Page'
import RelateItems from '../components/RelateItems'
import { useDialog } from '../components/Dialog'
import { useAuth } from '../context/AuthContext'
import { removeLinks, resetPositions, savePositions } from '../data/api'
import { useLibrary } from '../data/library'
import type { SavedPositions } from '../hooks/useGraphPositions'
import type { ItemCategory, RelicItem } from '../types/models'
import { buildGraph, searchNodes, type GraphNode } from '../utils/graph'
import { isDeleted } from '../utils/trash'

const TYPES: { key: ItemCategory; label: string }[] = [
  { key: 'link', label: 'Links' },
  { key: 'note', label: 'Notes' },
  { key: 'file', label: 'Files' },
]
const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }
/** How many of the most connected items are listed beside the graph. */
const TOP = 6
/** How many unconnected items show before "Show all". */
const UNLINKED = 6

const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'

function Stat({ icon: Icon, tint, count, label }: { icon: LucideIcon; tint: string; count: number; label: string }) {
  return (
    <div className={`${panel} flex h-full items-center gap-3.5 px-4 py-3.5`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} />
      </span>
      <span>
        <span className="block text-2xl font-bold text-slate-900 dark:text-slate-50">{count}</span>
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </span>
    </div>
  )
}

function Badge({ item }: { item: RelicItem }) {
  const Icon = ICONS[item.category] ?? FileText
  const color = CATEGORY_COLORS[item.category]
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color}26`, color }}>
      <Icon size={16} />
    </span>
  )
}

/** The item chosen in the graph: what it connects to, and what can be done with it. */
function Selected({
  node,
  neighbours,
  onSelect,
  onRemove,
  onRelate,
  onClose,
}: {
  node: GraphNode
  neighbours: RelicItem[]
  onSelect: (id: string) => void
  onRemove: (otherId: string) => void
  onRelate: () => void
  onClose: () => void
}) {
  const { item } = node
  return (
    <aside aria-label="Selected item" className={`${panel} p-4`}>
      <div className="flex items-start gap-3">
        <Badge item={item} />
        <h2 className="min-w-0 flex-1 break-words text-sm font-bold leading-5 text-slate-900 dark:text-slate-50">{item.title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
          <X size={16} />
        </button>
      </div>
      {item.note && <p className="mt-3 line-clamp-3 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.note}</p>}
      <Link to={`/items/${item.id}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
        Open item <ArrowRight size={15} />
      </Link>

      <p className="mt-4 mb-1 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
        Connected to {neighbours.length}
      </p>
      <ul className="max-h-72 overflow-y-auto">
        {neighbours.map((other) => (
          <li key={other.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelect(other.id)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[other.category] }} />
              <span className="min-w-0 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{other.title}</span>
            </button>
            <button
              type="button"
              aria-label={`Remove relation to ${other.title}`}
              title="Remove relation"
              onClick={() => onRemove(other.id)}
              className="shrink-0 cursor-pointer p-1.5 text-slate-400 hover:text-red-500"
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onRelate}
        className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:border-indigo-500"
      >
        <Plus size={15} /> Add related items
      </button>
    </aside>
  )
}

/** Items with no relations yet, each one a press away from getting some. */
function Unlinked({ items, onRelate }: { items: RelicItem[]; onRelate: (item: RelicItem) => void }) {
  const [all, setAll] = useState(false)
  if (items.length === 0) return null

  return (
    <section id="unlinked" className="mt-8 scroll-mt-6">
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">Not connected yet</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500 dark:text-slate-400">Choose “Connect” to relate one to other items.</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(all ? items : items.slice(0, UNLINKED)).map((item) => (
          <li key={item.id} className={`${panel} flex items-center gap-3 p-3`}>
            <Badge item={item} />
            <Link to={`/items/${item.id}`} className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800 hover:text-indigo-500 dark:text-slate-100">
              {item.title}
            </Link>
            <button
              type="button"
              aria-label={`Connect ${item.title}`}
              onClick={() => onRelate(item)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:border-indigo-500"
            >
              <Plus size={13} /> Connect
            </button>
          </li>
        ))}
      </ul>
      {!all && items.length > UNLINKED && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 cursor-pointer text-sm font-bold text-indigo-500">
          Show all {items.length}
        </button>
      )}
    </section>
  )
}

export default function Relations() {
  const { user } = useAuth()
  const { items, links, positions, loading, error, reload } = useLibrary()
  const [failed, setFailed] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [hidden, setHidden] = useState<ReadonlySet<ItemCategory>>(new Set())
  const [highlight, setHighlight] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  /** The item the picker is adding relations to. */
  const [relating, setRelating] = useState<RelicItem | null>(null)
  const dialog = useDialog()
  const live = useMemo(() => items.filter((i) => !isDeleted(i)), [items])
  const graph = useMemo(() => buildGraph(live, links), [live, links])

  const shown = graph.nodes.filter((n) => !hidden.has(n.item.category))
  const found = query.trim() ? searchNodes(shown, query) : null
  // Gone from the picture, by a filter or its last relation being removed, means no longer chosen
  const chosen = shown.find((n) => n.item.id === selected)
  const neighbourIds = new Set(
    graph.edges.flatMap((e) => (e.source === chosen?.item.id ? [e.target] : e.target === chosen?.item.id ? [e.source] : [])),
  )
  const linked = new Set(graph.nodes.map((n) => n.item.id))
  const unlinked = live.filter((i) => !linked.has(i.id))

  const toggle = (category: ItemCategory) =>
    setHidden((current) => {
      const next = new Set(current)
      if (!next.delete(category)) next.add(category)
      return next
    })

  const save = (changes: SavedPositions) => {
    if (!user) return
    setFailed(null)
    savePositions(user.id, changes).catch((err) => {
      console.error('Failed to save the arrangement:', err)
      setFailed('Couldn’t save where you put that.')
    })
  }

  const unrelate = async (id: string, otherId: string) => {
    setFailed(null)
    const between = links.filter((l) => (l.fromId === id && l.toId === otherId) || (l.toId === id && l.fromId === otherId))
    try {
      await removeLinks(between.map((l) => l.id))
    } catch (err) {
      console.error('Failed to remove the relation:', err)
      setFailed('Couldn’t remove that relation. Try again.')
    }
    await reload()
  }

  const reset = async () => {
    if (!user || !(await dialog.confirm({ title: 'Reset the arrangement?', message: 'The graph is arranged automatically again, and where you put things is forgotten.', confirmLabel: 'Reset' }))) return
    setFailed(null)
    try {
      await resetPositions(user.id)
      await reload()
      // Starts the drawing afresh, without the positions dropped in it
      setVersion((v) => v + 1)
    } catch (err) {
      console.error('Failed to reset the arrangement:', err)
      setFailed('Couldn’t reset. Try again.')
    }
  }

  return (
    <Page
      title="Relations"
      subtitle="How your items connect."
      action={
        <Link to="/items/new" className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">
          <Plus size={16} /> New item
        </Link>
      }
    >
      {(failed || error) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : graph.nodes.length === 0 ? (
        <>
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-500">
              <Waypoints size={26} />
            </span>
            <p className="mt-4 text-base font-bold text-slate-800 dark:text-slate-100">No relations yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Relate items that belong together and they appear here as a map.
            </p>
            {unlinked.length === 0 && (
              <Link to="/items/new" className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
                Save your first item
              </Link>
            )}
          </div>
          <Unlinked items={unlinked} onRelate={setRelating} />
        </>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat icon={Network} tint="bg-indigo-500/15 text-indigo-500" count={graph.nodes.length} label="Connected items" />
            <Stat icon={Waypoints} tint="bg-pink-500/15 text-pink-500" count={graph.edges.length} label="Relations" />
            <Stat icon={Boxes} tint="bg-emerald-500/15 text-emerald-500" count={graph.groupCount} label="Groups" />
            <a href="#unlinked" className="rounded-2xl hover:ring-2 hover:ring-amber-500/50">
              <Stat icon={CircleDashed} tint="bg-amber-500/15 text-amber-500" count={graph.unlinkedCount} label="Unlinked items" />
            </a>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className={`${panel} flex min-w-0 flex-1 basis-60 items-center gap-3 px-4 focus-within:border-indigo-500`}>
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                type="search"
                aria-label="Find in graph"
                placeholder="Find in graph by title or tag"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none"
              />
              {found && <span className="shrink-0 text-xs font-semibold text-slate-400">{found.length} found</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              {TYPES.map(({ key, label }) => {
                const on = !hidden.has(key)
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    title={on ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                    onClick={() => toggle(key)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold ${
                      on
                        ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                        : 'border-dashed border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? CATEGORY_COLORS[key] : 'transparent', boxShadow: `0 0 0 1.5px ${CATEGORY_COLORS[key]}` }} />
                    {label}
                    <span className="text-xs text-slate-400">{graph.nodes.filter((n) => n.item.category === key).length}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div>
              <Graph
                key={version}
                graph={graph}
                saved={positions}
                onSave={save}
                hidden={hidden}
                matches={found && new Set(found.map((n) => n.item.id))}
                highlight={highlight}
                selected={chosen?.item.id ?? null}
                onSelect={setSelected}
              />
              <p className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                <span>Click an item to see its connections, and again to open it. Drag to move, scroll to zoom.</span>
                <button type="button" onClick={() => void reset()} className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-slate-500 hover:text-indigo-500">
                  <RotateCcw size={12} /> Reset arrangement
                </button>
              </p>
            </div>

            {chosen ? (
              <Selected
                node={chosen}
                neighbours={live.filter((i) => neighbourIds.has(i.id))}
                onSelect={setSelected}
                onRemove={(otherId) => void unrelate(chosen.item.id, otherId)}
                onRelate={() => setRelating(chosen.item)}
                onClose={() => setSelected(null)}
              />
            ) : (
              <aside className={`${panel} p-3`}>
                <h2 className="px-2 pt-1 pb-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                  {found ? 'Matches' : 'Most connected'}
                </h2>
                <ul>
                  {(found ?? shown).slice(0, found ? undefined : TOP).map(({ item, degree }) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setHighlight(null)
                          setSelected(item.id)
                        }}
                        onMouseEnter={() => setHighlight(item.id)}
                        onMouseLeave={() => setHighlight(null)}
                        onFocus={() => setHighlight(item.id)}
                        onBlur={() => setHighlight(null)}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[item.category] }} />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{item.title}</span>
                        <span className="shrink-0 text-xs font-bold text-slate-400" title={`${degree} related`}>{degree}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {(found ?? shown).length === 0 && <p className="px-2 pb-2 text-sm text-slate-400">Nothing to show.</p>}
              </aside>
            )}
          </div>
          <Unlinked items={unlinked} onRelate={setRelating} />
        </>
      )}
      {relating && <RelateItems item={relating} onClose={() => setRelating(null)} />}
    </Page>
  )
}

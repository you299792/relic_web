import { useMemo, useState } from 'react'
import { Boxes, CircleDashed, Network, RotateCcw, Search, Waypoints, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import Empty from '../components/Empty'
import Graph, { CATEGORY_COLORS } from '../components/Graph'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import { useAuth } from '../context/AuthContext'
import { resetPositions, savePositions } from '../data/api'
import { useLibrary } from '../data/library'
import type { SavedPositions } from '../hooks/useGraphPositions'
import type { ItemCategory } from '../types/models'
import { buildGraph, searchNodes } from '../utils/graph'
import { isDeleted } from '../utils/trash'

const TYPES: { key: ItemCategory; label: string }[] = [
  { key: 'link', label: 'Links' },
  { key: 'note', label: 'Notes' },
  { key: 'file', label: 'Files' },
]
/** How many of the most connected items are listed beside the graph. */
const TOP = 6

const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'

function Stat({ icon: Icon, tint, count, label }: { icon: LucideIcon; tint: string; count: number; label: string }) {
  return (
    <div className={`${panel} flex items-center gap-3.5 px-4 py-3.5`}>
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

export default function Relations() {
  const { user } = useAuth()
  const { items, links, positions, loading, error, reload } = useLibrary()
  const [failed, setFailed] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [hidden, setHidden] = useState<ReadonlySet<ItemCategory>>(new Set())
  const [highlight, setHighlight] = useState<string | null>(null)
  const dialog = useDialog()
  const graph = useMemo(() => buildGraph(items.filter((i) => !isDeleted(i)), links), [items, links])

  const shown = graph.nodes.filter((n) => !hidden.has(n.item.category))
  const found = query.trim() ? searchNodes(shown, query) : null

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
    <Page title="Relations" subtitle="How your items connect.">
      {(failed || error) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : graph.nodes.length === 0 ? (
        <Empty
          icon={Waypoints}
          action={
            <Link to="/" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
              Choose an item
            </Link>
          }
        >
          No relations yet. Open an item and add a related item, and they appear here as a map.
        </Empty>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat icon={Network} tint="bg-indigo-500/15 text-indigo-500" count={graph.nodes.length} label="Connected items" />
            <Stat icon={Waypoints} tint="bg-pink-500/15 text-pink-500" count={graph.edges.length} label="Relations" />
            <Stat icon={Boxes} tint="bg-emerald-500/15 text-emerald-500" count={graph.groupCount} label="Groups" />
            <Stat icon={CircleDashed} tint="bg-amber-500/15 text-amber-500" count={graph.unlinkedCount} label="Unlinked items" />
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

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17rem]">
            <div>
              <Graph
                key={version}
                graph={graph}
                saved={positions}
                onSave={save}
                hidden={hidden}
                matches={found && new Set(found.map((n) => n.item.id))}
                highlight={highlight}
              />
              <p className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                <span>Point at an item to see its links. Drag to move, scroll to zoom, click to open.</span>
                <button type="button" onClick={() => void reset()} className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-slate-500 hover:text-indigo-500">
                  <RotateCcw size={12} /> Reset arrangement
                </button>
              </p>
            </div>

            <aside className={`${panel} p-3`}>
              <h2 className="px-2 pt-1 pb-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                {found ? 'Matches' : 'Most connected'}
              </h2>
              <ul>
                {(found ?? shown).slice(0, found ? undefined : TOP).map(({ item, degree }) => (
                  <li key={item.id}>
                    <Link
                      to={`/items/${item.id}`}
                      onMouseEnter={() => setHighlight(item.id)}
                      onMouseLeave={() => setHighlight(null)}
                      onFocus={() => setHighlight(item.id)}
                      onBlur={() => setHighlight(null)}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[item.category] }} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{item.title}</span>
                      <span className="shrink-0 text-xs font-bold text-slate-400" title={`${degree} related`}>{degree}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {(found ?? shown).length === 0 && <p className="px-2 pb-2 text-sm text-slate-400">Nothing to show.</p>}
            </aside>
          </div>
        </>
      )}
    </Page>
  )
}

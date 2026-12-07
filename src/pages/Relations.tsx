import { useMemo, useState } from 'react'
import { Waypoints } from 'lucide-react'
import Empty from '../components/Empty'
import Graph, { CATEGORY_COLORS } from '../components/Graph'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { resetPositions, savePositions } from '../data/api'
import { useLibrary } from '../data/library'
import type { SavedPositions } from '../hooks/useGraphPositions'
import { buildGraph } from '../utils/graph'
import { isDeleted } from '../utils/trash'

export default function Relations() {
  const { user } = useAuth()
  const { items, links, positions, loading, error, reload } = useLibrary()
  const [failed, setFailed] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const graph = useMemo(() => buildGraph(items.filter((i) => !isDeleted(i)), links), [items, links])

  const save = (changes: SavedPositions) => {
    if (!user) return
    setFailed(null)
    savePositions(user.id, changes).catch((err) => {
      console.error('Failed to save the arrangement:', err)
      setFailed('Couldn’t save where you put that.')
    })
  }

  const reset = async () => {
    if (!user || !window.confirm('Arrange the graph automatically again? Your arrangement is forgotten.')) return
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
        <Empty icon={Waypoints}>No relations yet. Open an item and add a related item.</Empty>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
            <span>{graph.nodes.length} connected</span>
            <span>{graph.edges.length} {graph.edges.length === 1 ? 'relation' : 'relations'}</span>
            <span>{graph.groupCount} {graph.groupCount === 1 ? 'group' : 'groups'}</span>
            <span>{graph.unlinkedCount} unlinked</span>
            {(Object.keys(CATEGORY_COLORS) as (keyof typeof CATEGORY_COLORS)[]).map((category) => (
              <span key={category} className="flex items-center gap-1.5 capitalize">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[category] }} />
                {category}
              </span>
            ))}
          </div>
          <Graph key={version} graph={graph} saved={positions} onSave={save} />
          <p className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
            <span>Drag to move, scroll to zoom, click an item to open it.</span>
            <button type="button" onClick={() => void reset()} className="cursor-pointer font-bold text-slate-500">
              Reset arrangement
            </button>
          </p>
        </>
      )}
    </Page>
  )
}

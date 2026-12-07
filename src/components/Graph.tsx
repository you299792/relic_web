import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SavedPositions } from '../hooks/useGraphPositions'
import type { ItemCategory } from '../types/models'
import { arrangeNodes, type Point, type RelationGraph } from '../utils/graph'

export const CATEGORY_COLORS: Record<ItemCategory, string> = { link: '#6366F1', note: '#F59E0B', file: '#10B981' }

const PADDING = 60
/** A press that moves less than this, in screen pixels, is a click. */
const CLICK_SLOP = 4

interface View {
  x: number
  y: number
  w: number
  h: number
}

interface Drag {
  id: string | null
  clientX: number
  clientY: number
  /** Where the press started, in the graph's own units. */
  from: Point
  view: View
  moved: boolean
}

const shorten = (text: string) => (text.length > 22 ? `${text.slice(0, 21)}…` : text)

interface GraphProps {
  graph: RelationGraph
  saved: SavedPositions
  onSave: (positions: SavedPositions) => void
}

export default function Graph({ graph, saved, onSave }: GraphProps) {
  const navigate = useNavigate()
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  /** Positions dropped here, shown before the account has sent them back. */
  const [dropped, setDropped] = useState<SavedPositions>({})
  const [moving, setMoving] = useState<{ id: string; point: Point } | null>(null)
  /** Null shows the whole graph. */
  const [view, setView] = useState<View | null>(null)

  const positions = useMemo(
    () => arrangeNodes(graph.nodes.map((n) => n.item.id), graph.edges, { ...saved, ...dropped }, PADDING),
    [graph, saved, dropped]
  )

  const fit = useMemo<View>(() => {
    const points = [...positions.values()]
    const xs = points.map((p) => p.x)
    const ys = points.map((p) => p.y)
    const x = Math.min(...xs) - PADDING
    const y = Math.min(...ys) - PADDING
    // A tiny graph is not blown up to fill the page
    const w = Math.max(Math.max(...xs) - x + PADDING, 500)
    const h = Math.max(Math.max(...ys) - y + PADDING, 350)
    return { x: x - (w - (Math.max(...xs) - x + PADDING)) / 2, y: y - (h - (Math.max(...ys) - y + PADDING)) / 2, w, h }
  }, [positions])
  const shown = view ?? fit

  const toGraph = (clientX: number, clientY: number): Point => {
    const matrix = svg.current!.getScreenCTM()!.inverse()
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix)
    return { x: point.x, y: point.y }
  }

  const zoom = (factor: number, around?: Point) => {
    setView((current) => {
      const v = current ?? fit
      const w = Math.min(Math.max(v.w * factor, 150), fit.w * 4)
      const scale = w / v.w
      const centre = around ?? { x: v.x + v.w / 2, y: v.y + v.h / 2 }
      return { x: centre.x - (centre.x - v.x) * scale, y: centre.y - (centre.y - v.y) * scale, w, h: v.h * scale }
    })
  }

  // Added directly, as React's own wheel handler can't stop the page from scrolling
  const zoomRef = useRef(zoom)
  useEffect(() => {
    zoomRef.current = zoom
  })
  useEffect(() => {
    const element = svg.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomRef.current(e.deltaY > 0 ? 1.15 : 1 / 1.15, toGraph(e.clientX, e.clientY))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id') ?? null
    svg.current!.setPointerCapture(e.pointerId)
    // Held still while dragging, so the picture doesn't resize under the pointer
    setView(shown)
    drag.current = { id, clientX: e.clientX, clientY: e.clientY, from: toGraph(e.clientX, e.clientY), view: shown, moved: false }
  }

  const pointFor = (current: Drag, e: PointerEvent): Point => {
    const to = toGraph(e.clientX, e.clientY)
    const start = positions.get(current.id!)!
    return { x: start.x + to.x - current.from.x, y: start.y + to.y - current.from.y }
  }

  const move = (e: PointerEvent) => {
    const current = drag.current
    if (!current) return
    if (!current.moved && Math.hypot(e.clientX - current.clientX, e.clientY - current.clientY) < CLICK_SLOP) return
    current.moved = true
    if (current.id) {
      setMoving({ id: current.id, point: pointFor(current, e) })
    } else {
      const scale = svg.current!.getScreenCTM()!.a
      setView({
        ...current.view,
        x: current.view.x - (e.clientX - current.clientX) / scale,
        y: current.view.y - (e.clientY - current.clientY) / scale,
      })
    }
  }

  const up = (e: PointerEvent) => {
    const current = drag.current
    drag.current = null
    setMoving(null)
    if (!current?.id) return
    if (!current.moved) return void navigate(`/items/${current.id}`)
    // The first move saves every node, so the others don't rearrange themselves afterwards
    const changes: Record<string, Point> = {}
    for (const [id, point] of positions) if (!(id in saved) && !(id in dropped)) changes[id] = point
    changes[current.id] = pointFor(current, e)
    setDropped((d) => ({ ...d, ...changes }))
    onSave(changes)
  }

  const at = (id: string) => (moving?.id === id ? moving.point : positions.get(id)!)
  const button = 'cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-bold text-slate-700 dark:text-slate-200'

  return (
    <div className="relative">
      <div className="absolute top-3 right-3 flex gap-2">
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)} className={button}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)} className={button}>+</button>
        <button type="button" onClick={() => setView(null)} className={button}>Fit</button>
      </div>
      <svg
        ref={svg}
        viewBox={`${shown.x} ${shown.y} ${shown.w} ${shown.h}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null
          setMoving(null)
        }}
        className="h-[65vh] w-full touch-none select-none rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        {graph.edges.map((edge) => {
          const a = at(edge.source)
          const b = at(edge.target)
          return <line key={`${edge.source}-${edge.target}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth={1.5} />
        })}
        {graph.nodes.map(({ item, degree }) => {
          const { x, y } = at(item.id)
          return (
            <g key={item.id} data-id={item.id} transform={`translate(${x} ${y})`} className="cursor-pointer">
              <title>{item.title}</title>
              <circle r={Math.min(10 + degree * 2, 20)} fill={CATEGORY_COLORS[item.category]} />
              <text y={Math.min(10 + degree * 2, 20) + 14} textAnchor="middle" fontSize={11} className="fill-slate-600 dark:fill-slate-300 font-semibold">
                {shorten(item.title)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

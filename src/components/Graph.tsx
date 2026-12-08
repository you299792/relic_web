import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { FileText, Link as LinkIcon, Maximize, Paperclip, ZoomIn, ZoomOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { SavedPositions } from '../hooks/useGraphPositions'
import type { ItemCategory } from '../types/models'
import { arrangeNodes, type Point, type RelationGraph } from '../utils/graph'

export const CATEGORY_COLORS: Record<ItemCategory, string> = { link: '#6366F1', note: '#F59E0B', file: '#10B981' }

const ICONS = { link: LinkIcon, note: FileText, file: Paperclip }

const radius = (degree: number) => Math.min(12 + degree * 2, 20)

// Drawn further apart than they are stored, so titles have room. The phone shares the stored positions
const SPREAD = { x: 1.6, y: 1.25 }
const spread = (p: Point): Point => ({ x: p.x * SPREAD.x, y: p.y * SPREAD.y })
const unspread = (p: Point): Point => ({ x: p.x / SPREAD.x, y: p.y / SPREAD.y })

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
  /** The view to go back to if this turns out to be a click. */
  before: View | null
  moved: boolean
}

const shorten = (text: string) => (text.length > 20 ? `${text.slice(0, 19)}…` : text)

interface GraphProps {
  graph: RelationGraph
  saved: SavedPositions
  onSave: (positions: SavedPositions) => void
  /** Types left out of the picture. The others keep their places. */
  hidden: ReadonlySet<ItemCategory>
  /** The items a search found, or null when not searching. */
  matches: ReadonlySet<string> | null
  /** An item pointed at outside the graph. */
  highlight: string | null
  /** The item chosen by a click; a second click opens it. */
  selected: string | null
  onSelect: (id: string | null) => void
}

export default function Graph({ graph, saved, onSave, hidden, matches, highlight, selected, onSelect }: GraphProps) {
  const navigate = useNavigate()
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  /** Positions dropped here, shown before the account has sent them back. */
  const [dropped, setDropped] = useState<SavedPositions>({})
  const [moving, setMoving] = useState<{ id: string; point: Point } | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  /** Null shows the whole graph. */
  const [view, setView] = useState<View | null>(null)

  const positions = useMemo(
    () => {
      const arranged = arrangeNodes(graph.nodes.map((n) => n.item.id), graph.edges, { ...saved, ...dropped }, PADDING)
      return new Map([...arranged].map(([id, point]) => [id, spread(point)]))
    },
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
    drag.current = { id, clientX: e.clientX, clientY: e.clientY, from: toGraph(e.clientX, e.clientY), view: shown, before: view, moved: false }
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
    if (!current) return
    if (!current.moved) {
      // A click leaves the picture free to fit itself again
      setView(current.before)
      if (current.id && current.id === selected) return void navigate(`/items/${current.id}`)
      return onSelect(current.id)
    }
    if (!current.id) return
    // The first move saves every node, so the others don't rearrange themselves afterwards
    const changes: Record<string, Point> = {}
    for (const [id, point] of positions) if (!(id in saved) && !(id in dropped)) changes[id] = unspread(point)
    changes[current.id] = unspread(pointFor(current, e))
    setDropped((d) => ({ ...d, ...changes }))
    onSave(changes)
  }

  const at = (id: string) => (moving?.id === id ? moving.point : positions.get(id)!)

  const nodes = graph.nodes.filter((n) => !hidden.has(n.item.category))
  const visible = new Set(nodes.map((n) => n.item.id))
  const edges = graph.edges.filter((e) => visible.has(e.source) && visible.has(e.target))
  // What stays bright: the item pointed at and its neighbours, or what a search found
  const pointed = moving?.id ?? hovered ?? highlight ?? selected
  const focus = pointed
    ? new Set([pointed, ...edges.flatMap((e) => (e.source === pointed ? [e.target] : e.target === pointed ? [e.source] : []))])
    : matches

  const button =
    'flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'

  return (
    <div className="relative">
      <div className="absolute right-3 bottom-3 flex gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 p-1 shadow-lg">
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)} className={button}><ZoomOut size={16} /></button>
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)} className={button}><ZoomIn size={16} /></button>
        <button type="button" onClick={() => setView(null)} className={button}><Maximize size={14} /> Fit</button>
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
        className="h-[65vh] min-h-96 w-full touch-none select-none rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 bg-[radial-gradient(var(--color-slate-200)_1px,transparent_1px)] dark:bg-[radial-gradient(var(--color-slate-800)_1px,transparent_1px)] [background-size:22px_22px]"
      >
        {edges.map((edge) => {
          const a = at(edge.source)
          const b = at(edge.target)
          const lit = pointed && (edge.source === pointed || edge.target === pointed)
          const dim = focus && !(focus.has(edge.source) && focus.has(edge.target))
          return (
            <line
              key={`${edge.source}-${edge.target}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={lit ? 'stroke-indigo-500' : 'stroke-slate-300 dark:stroke-slate-600'}
              strokeWidth={lit ? 2.5 : 1.5}
              opacity={dim ? 0.2 : 1}
            />
          )
        })}
        {nodes.map(({ item, degree }) => {
          const { x, y } = at(item.id)
          const r = radius(degree)
          const Icon = ICONS[item.category] ?? FileText
          const color = CATEGORY_COLORS[item.category]
          return (
            <g
              key={item.id}
              data-id={item.id}
              transform={`translate(${x} ${y})`}
              onPointerEnter={() => setHovered(item.id)}
              onPointerLeave={() => setHovered(null)}
              opacity={focus && !focus.has(item.id) ? 0.25 : 1}
              className="cursor-pointer transition-opacity"
            >
              <title>{item.title}</title>
              <circle r={r + 7} fill={color} opacity={pointed === item.id || matches?.has(item.id) ? 0.35 : 0.15} />
              <circle r={r} fill={color} />
              {selected === item.id && <circle r={r + 5} fill="none" stroke={color} strokeWidth={2.5} />}
              <Icon x={-r / 2} y={-r / 2} size={r} color="white" />
              <text
                y={r + 18}
                textAnchor="middle"
                fontSize={11}
                strokeWidth={4}
                className="fill-slate-700 dark:fill-slate-200 stroke-white dark:stroke-slate-900 font-semibold [paint-order:stroke]"
              >
                {shorten(item.title)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

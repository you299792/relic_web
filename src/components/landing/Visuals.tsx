/** The drawings on the front page. All decoration: made from the same icons and colors as the app. */
import type { ReactNode } from 'react'
import { Check, FileText, Folder, Hash, Link as LinkIcon, Paperclip, RefreshCw, Search, type LucideIcon } from 'lucide-react'
import { CATEGORY_COLORS } from '../Graph'

const card = 'rounded-2xl bg-white dark:bg-slate-900 shadow-2xl shadow-indigo-950/25'

/** Gray strokes standing in for text. */
function Line({ w, strong }: { w: string; strong?: boolean }) {
  return <span className={`block h-1.5 rounded-full ${strong ? 'bg-slate-400 dark:bg-slate-500' : 'bg-slate-200 dark:bg-slate-700'} ${w}`} />
}

function Badge({ icon: Icon, color, size = 'h-9 w-9' }: { icon: LucideIcon; color: string; size?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl text-white ${size}`} style={{ background: color }}>
      <Icon size={17} />
    </span>
  )
}

/** Outlined circles, squares and triangles drifting in the background. */
export function Shapes({ className = 'text-indigo-400/40' }: { className?: string }) {
  const shape = 'absolute motion-safe:animate-drift'
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden ${className}`}>
      <span className={`${shape} top-[14%] left-[6%] h-6 w-6 rounded-full border-2 border-current`} />
      <span className={`${shape} top-[30%] left-[92%] h-3 w-3 rounded-full border-2 border-current [animation-delay:-2s]`} />
      <span className={`${shape} top-[62%] left-[3%] h-5 w-5 rotate-12 border-2 border-current [animation-delay:-4s]`} />
      <span className={`${shape} top-[84%] left-[90%] h-5 w-5 -rotate-12 border-2 border-current [animation-delay:-1s]`} />
      <svg className={`${shape} top-[9%] left-[76%] [animation-delay:-3s]`} width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 11 18 3v16Z" />
      </svg>
      <svg className={`${shape} top-[90%] left-[24%] [animation-delay:-5s]`} width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 11 4 3v16Z" />
      </svg>
    </div>
  )
}

/** Holds a drawing of a fixed size, shrinking it on narrow screens. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative flex h-[19rem] w-full items-center justify-center overflow-hidden sm:h-[28rem]">
      <div className="relative h-[28rem] w-[30rem] shrink-0 scale-[0.66] sm:scale-100">{children}</div>
    </div>
  )
}

/** Saved things circling one archive, joined by moving lines. */
export function Constellation({ adaptive = false }: { adaptive?: boolean }) {
  const float = 'absolute motion-safe:animate-float'
  return (
    <Stage>
      <div
        className={`absolute top-1/2 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full border ${
          adaptive ? 'border-indigo-300/45 dark:border-white/10' : 'border-white/10'
        }`}
      />
      <div
        className={`absolute top-1/2 left-1/2 h-[17rem] w-[17rem] -translate-x-1/2 -translate-y-1/2 rounded-full border ${
          adaptive ? 'border-indigo-300/55 bg-indigo-500/5 dark:border-white/15 dark:bg-white/5' : 'border-white/15 bg-white/5'
        }`}
      />
      <svg
        viewBox="0 0 480 448"
        className={`absolute inset-0 h-full w-full ${adaptive ? 'stroke-indigo-400/65 dark:stroke-white/45' : 'stroke-white/45'}`}
        fill="none"
        strokeWidth="2"
        strokeDasharray="3 9"
        strokeLinecap="round"
      >
        {['M240 224 95 80', 'M240 224 385 95', 'M240 224 90 330', 'M240 224 375 345', 'M95 80 385 95'].map((d) => (
          <path key={d} d={d} className="motion-safe:animate-flow" />
        ))}
      </svg>
      <div
        className={`absolute top-1/2 left-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[2rem] bg-white shadow-2xl ring-8 ${
          adaptive ? 'shadow-indigo-500/25 ring-indigo-500/15 dark:shadow-indigo-500/60 dark:ring-white/15' : 'shadow-indigo-500/60 ring-white/15'
        }`}
      >
        <img src="/relic-logo.png" alt="" className="h-16 w-16 object-contain" />
      </div>

      <div className={`${float} top-4 left-3 w-44`}>
        <div className={`${card} -rotate-6 p-3`}>
          <span className="flex h-16 items-center justify-center rounded-xl bg-linear-to-br from-indigo-400 to-violet-500 text-white">
            <LinkIcon size={26} />
          </span>
          <p className="mt-2.5 text-[13px] font-bold text-slate-800 dark:text-slate-100">A guide to type scales</p>
          <p className="text-[11px] font-semibold text-indigo-500">Link</p>
        </div>
      </div>
      <div className={`${float} top-8 right-2 w-40 [animation-delay:-1.5s]`}>
        <div className="rotate-6 rounded-2xl bg-amber-100 p-3.5 shadow-2xl shadow-indigo-950/25">
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600">
            <FileText size={12} /> Note
          </p>
          <p className="mt-1.5 text-[13px] leading-snug font-bold text-amber-950">Ideas for chapter three</p>
          <span className="mt-2 block h-1.5 w-24 rounded-full bg-amber-300" />
          <span className="mt-1.5 block h-1.5 w-16 rounded-full bg-amber-300" />
        </div>
      </div>
      <div className={`${float} bottom-14 left-0 [animation-delay:-3s]`}>
        <div className={`${card} flex w-48 rotate-3 items-center gap-3 p-3`}>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-[11px] font-extrabold text-white">PDF</span>
          <span>
            <span className="block text-[13px] font-bold text-slate-800 dark:text-slate-100">Lease agreement</span>
            <span className="block text-[11px] font-semibold text-emerald-500">File</span>
          </span>
        </div>
      </div>
      <div className={`${float} right-4 bottom-8 [animation-delay:-4.5s]`}>
        <div className={`${card} grid w-36 -rotate-3 grid-cols-2 gap-1 p-2`}>
          <span className="h-14 rounded-lg bg-linear-to-br from-sky-400 to-blue-600" />
          <span className="h-14 rounded-lg bg-linear-to-br from-pink-400 to-rose-600" />
          <span className="h-14 rounded-lg bg-linear-to-br from-emerald-400 to-teal-600" />
          <span className="flex h-14 items-center justify-center rounded-lg bg-slate-800 text-sm font-extrabold text-white">+4</span>
        </div>
      </div>
      <span className={`${float} top-44 right-3 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-indigo-600 shadow-xl [animation-delay:-2s]`}>#design</span>
      <span className={`${float} bottom-2 left-52 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-pink-500 shadow-xl [animation-delay:-5s]`}>#reading</span>
    </Stage>
  )
}

/** A small picture of the Home screen. */
export function AppWindow() {
  return (
    <Stage>
      {/* Arcs behind the window */}
      <div className="absolute top-1 right-0 h-40 w-40 rounded-full border-[28px] border-indigo-500" />
      <div className="absolute bottom-4 left-0 h-32 w-32 rounded-full border-[22px] border-pink-400/70" />
      <div className="absolute inset-x-5 top-12 overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shadow-2xl shadow-indigo-950/20">
        <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 flex h-6 flex-1 items-center gap-2 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[10px] font-semibold text-slate-400">
            <Search size={10} /> Search items, tags, notes...
          </span>
        </div>
        <div className="flex">
          <div className="w-28 space-y-1.5 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-50">
              <img src="/relic-logo.png" alt="" className="h-4 w-4" /> Relic
            </p>
            <p className="rounded-lg bg-linear-to-r from-indigo-600 to-violet-600 px-2 py-1.5 text-[10px] font-bold text-white">Home</p>
            {['Search', 'Collections', 'Relations', 'Tags'].map((name) => (
              <p key={name} className="px-2 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">{name}</p>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2.5 p-3">
            <div className="overflow-hidden rounded-xl bg-white dark:bg-slate-900 shadow-sm">
              <span className="block h-16 bg-linear-to-br from-indigo-400 to-violet-500" />
              <div className="space-y-1.5 p-2.5">
                <Line w="w-20" strong />
                <Line w="w-14" />
              </div>
            </div>
            <div className="space-y-1.5 rounded-xl bg-amber-100 dark:bg-amber-400/15 p-2.5">
              <FileText size={13} className="text-amber-500" />
              <span className="block h-1.5 w-20 rounded-full bg-amber-400" />
              <span className="block h-1.5 w-24 rounded-full bg-amber-300" />
              <span className="block h-1.5 w-16 rounded-full bg-amber-300" />
              <span className="block h-1.5 w-20 rounded-full bg-amber-300" />
            </div>
            <div className="overflow-hidden rounded-xl bg-white dark:bg-slate-900 shadow-sm">
              <span className="flex h-12 items-center justify-center bg-emerald-50 dark:bg-emerald-950">
                <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">PDF</span>
              </span>
              <div className="space-y-1.5 p-2.5">
                <Line w="w-16" strong />
                <Line w="w-20" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-xl">
              <span className="bg-sky-400" />
              <span className="bg-pink-400" />
              <span className="bg-emerald-400" />
              <span className="bg-violet-400" />
            </div>
          </div>
        </div>
      </div>
      <div className={`${card} absolute right-1 bottom-12 flex items-center gap-2.5 px-4 py-3 motion-safe:animate-float`}>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
          <Check size={15} />
        </span>
        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Saved to your archive</span>
      </div>
    </Stage>
  )
}

const NODES = [
  { x: 240, y: 210, icon: FileText, color: CATEGORY_COLORS.note, label: 'Thesis notes', r: 34 },
  { x: 105, y: 90, icon: LinkIcon, color: CATEGORY_COLORS.link, label: 'Research article', r: 27 },
  { x: 372, y: 80, icon: Paperclip, color: CATEGORY_COLORS.file, label: 'Survey results', r: 27 },
  { x: 400, y: 285, icon: LinkIcon, color: CATEGORY_COLORS.link, label: 'A talk to rewatch', r: 24 },
  { x: 205, y: 360, icon: FileText, color: CATEGORY_COLORS.note, label: 'Open questions', r: 24 },
  { x: 65, y: 250, icon: Paperclip, color: CATEGORY_COLORS.file, label: 'Interview audio', r: 22 },
]
const EDGES = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [4, 5], [2, 3]]

/** The Relations map, enlarged. */
export function RelationMap({ adaptive = false }: { adaptive?: boolean }) {
  return (
    <Stage>
      <svg viewBox="0 0 480 448" className="h-full w-full">
        {EDGES.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={NODES[a].x}
            y1={NODES[a].y}
            x2={NODES[b].x}
            y2={NODES[b].y}
            strokeWidth="2"
            strokeDasharray="3 9"
            strokeLinecap="round"
            className={`motion-safe:animate-flow ${adaptive ? 'stroke-violet-300 opacity-90 dark:stroke-pink-300 dark:opacity-60' : 'stroke-pink-300 opacity-60'}`}
          />
        ))}
        {NODES.map(({ x, y, icon: Icon, color, label, r }) => (
          <g key={label} transform={`translate(${x} ${y})`}>
            <circle r={r + 12} fill={color} opacity="0.22" />
            <circle r={r} fill={color} />
            <Icon x={-r / 2} y={-r / 2} size={r} color="white" />
            <text y={r + 28} textAnchor="middle" fontSize="13" fontWeight="700" className={adaptive ? 'fill-slate-600 dark:fill-white' : 'fill-white'}>{label}</text>
          </g>
        ))}
      </svg>
    </Stage>
  )
}

const ROWS = [
  { icon: LinkIcon, color: CATEGORY_COLORS.link, title: 'A guide to type scales' },
  { icon: FileText, color: CATEGORY_COLORS.note, title: 'Ideas for chapter three' },
  { icon: Paperclip, color: CATEGORY_COLORS.file, title: 'Lease agreement' },
]

function Rows() {
  return (
    <div className="space-y-2">
      {ROWS.map(({ icon, color, title }) => (
        <div key={title} className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 p-2">
          <Badge icon={icon} color={color} size="h-8 w-8" />
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-bold text-slate-800 dark:text-slate-100">{title}</span>
            <span className="mt-1 block h-1 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />
          </span>
        </div>
      ))}
    </div>
  )
}

/** The phone app in front of a browser card, with the same items in both. */
export function Devices() {
  return (
    <Stage>
      <div className="absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10" />
      <div className={`${card} absolute top-14 right-0 w-72 border border-slate-200 dark:border-slate-800 p-4`}>
        <p className="mb-3 text-xs font-extrabold text-slate-900 dark:text-slate-50">On the web</p>
        <Rows />
      </div>
      <div className="absolute bottom-4 left-4 w-52 rounded-[2.5rem] border-[10px] border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xl shadow-indigo-950/30">
        <span className="mx-auto mb-3 block h-1.5 w-14 rounded-full bg-slate-900 dark:bg-slate-700" />
        <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-50">
          <img src="/relic-logo.png" alt="" className="h-4 w-4" /> On your phone
        </p>
        <Rows />
        <span className="mx-auto mt-10 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-2xl font-light text-white shadow-lg">+</span>
      </div>
      <span className="absolute top-[15.5rem] right-8 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl ring-8 ring-indigo-500/20 motion-safe:animate-float">
        <RefreshCw size={22} />
      </span>
    </Stage>
  )
}

/** Small pictures at the top of the feature cards. */
export const MINI = {
  save: (
    <div className="flex gap-2">
      <Badge icon={LinkIcon} color={CATEGORY_COLORS.link} />
      <Badge icon={FileText} color={CATEGORY_COLORS.note} />
      <Badge icon={Paperclip} color={CATEGORY_COLORS.file} />
    </div>
  ),
  organize: (
    <div className="flex items-end gap-2">
      <Folder size={34} color="#6366F1" fill="#6366F1" />
      <Folder size={44} color="#F59E0B" fill="#F59E0B" />
      <Folder size={34} color="#10B981" fill="#10B981" />
    </div>
  ),
  find: (
    <div className="flex w-40 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold">
      <Search size={14} className="text-indigo-500" />
      <span className="flex items-center text-slate-700 dark:text-slate-200">
        <Hash size={12} />design
      </span>
    </div>
  ),
  connect: (
    <svg width="130" height="50" viewBox="0 0 130 50">
      <path d="M14 34 64 14 114 36M14 34 114 36" fill="none" stroke="white" strokeWidth="2" opacity="0.6" />
      <circle cx="14" cy="34" r="11" fill="white" />
      <circle cx="64" cy="14" r="11" fill="white" />
      <circle cx="114" cy="36" r="11" fill="#F472B6" />
    </svg>
  ),
}

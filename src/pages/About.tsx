import { FileText, Folder, Lock, Plus, Smartphone, Tag, Trash2, Waypoints, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Constellation, Shapes } from '../components/landing/Visuals'
import { useLibrary } from '../data/library'
import { buildGraph } from '../utils/graph'
import { activeCollections, isDeleted, RETENTION_DAYS } from '../utils/trash'

const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
const lift = 'transition hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10'
const heading = 'mt-12 mb-4 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50'
// Light and soft in light mode; deep and muted in dark mode
const band =
  'border border-indigo-200/80 bg-linear-to-br from-indigo-50 via-white to-violet-50 text-slate-900 dark:border-white/10 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-900 dark:text-white'

// The phone app's About screen, reworded where the website works differently
const FEATURES: { icon: LucideIcon; color: string; title: string; text: string }[] = [
  { icon: FileText, color: '#6366F1', title: 'Save anything', text: 'Links, notes, photos, videos and documents, all in one place.' },
  { icon: Folder, color: '#F59E0B', title: 'Stay organised', text: 'Group items into folders and tag them so they are easy to find again.' },
  { icon: Waypoints, color: '#3B82F6', title: 'Connect ideas', text: 'Link related items together and explore how they connect in a graph.' },
  { icon: Lock, color: '#10B981', title: 'Yours alone', text: 'Your archive belongs to your account. Sign in to see it.' },
  { icon: Smartphone, color: '#EC4899', title: 'In step with your phone', text: 'Sign in to the phone app with the same account and your archive stays in step.' },
  { icon: Trash2, color: '#EF4444', title: 'Safe to delete', text: `Deleted items stay in Recently Deleted for ${RETENTION_DAYS} days before they are removed.` },
]

const STEPS = [
  { title: 'Save it', text: 'Add a link, write a note or upload a file as soon as you find it.' },
  { title: 'Sort it', text: 'Put it in a folder and give it tags, now or whenever you like.' },
  { title: 'Find it again', text: 'Search for it, or follow its connections to what is related.' },
]

export default function About() {
  const { items, collections, links, loading } = useLibrary()
  const live = items.filter((i) => !isDeleted(i))

  const stats: { to: string; icon: LucideIcon; color: string; label: string; count: number }[] = [
    { to: '/', icon: FileText, color: '#6366F1', label: 'Saved items', count: live.length },
    { to: '/collections', icon: Folder, color: '#F59E0B', label: 'Folders', count: activeCollections(collections).length },
    { to: '/tags', icon: Tag, color: '#10B981', label: 'Tags', count: new Set(live.flatMap((i) => i.tags)).size },
    { to: '/relations', icon: Waypoints, color: '#3B82F6', label: 'Connections', count: buildGraph(live, links).edges.length },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <section className={`relative grid items-center gap-4 overflow-hidden rounded-[2rem] p-7 sm:p-10 xl:grid-cols-2 ${band}`}>
        <Shapes className="text-indigo-400/25 dark:text-white/15" />
        <div className="relative">
          <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 dark:text-white/70">About Relic</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            A personal archive for the things worth keeping.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-600 dark:text-white/85">
            Save what you find, from a link you read to a photo you took, and find it again whenever you need it.
          </p>
        </div>
        {/* On phones the drawing borrows the padding, so its cards aren’t cut off */}
        <div className="min-w-0 opacity-90 max-sm:-mx-7">
          <Constellation adaptive />
        </div>
      </section>

      <h2 className={heading}>Your archive so far</h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(({ to, icon: Icon, color, label, count }) => (
          <li key={label}>
            <Link to={to} className={`${panel} ${lift} flex h-full flex-col items-center gap-3 p-4 text-center sm:flex-row sm:gap-4 sm:p-5 sm:text-left`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${color}26`, color }}>
                <Icon size={22} />
              </span>
              <span className="min-w-0">
                <span className="block text-3xl font-extrabold text-slate-900 dark:text-slate-50">{loading ? '–' : count}</span>
                <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className={heading}>What you can do</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, color, title, text }) => (
          <li key={title} className={`${panel} ${lift} relative overflow-hidden p-6`}>
            {/* A faint, oversized copy of the icon fills the corner */}
            <Icon aria-hidden="true" size={120} color={color} className="absolute -right-6 -bottom-6 opacity-10" />
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: `${color}26`, color }}>
              <Icon size={22} />
            </span>
            <h3 className="relative mt-4 text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
            <p className="relative mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>
          </li>
        ))}
      </ul>

      <h2 className={heading}>How it works</h2>
      <ol className={`${panel} grid gap-6 p-6 sm:p-8 md:grid-cols-3`}>
        {STEPS.map(({ title, text }, index) => (
          <li key={title} className="flex gap-4">
            <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-extrabold text-indigo-600 dark:text-indigo-300`}>
              {index + 1}
            </span>
            <span>
              <span className="block font-bold text-slate-900 dark:text-slate-100">{title}</span>
              <span className="mt-1 block text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className={`relative mt-12 flex flex-col items-center overflow-hidden rounded-[2rem] px-6 py-10 text-center ${band}`}>
        <Shapes className="text-indigo-400/25 dark:text-white/15" />
        <h2 className="relative text-2xl font-extrabold tracking-tight">Found something worth keeping?</h2>
        <Link to="/items/new" className="relative mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-xl hover:bg-indigo-700 dark:bg-white dark:text-indigo-700 dark:hover:bg-indigo-50">
          <Plus size={16} /> Save it to Relic
        </Link>
      </section>

      <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">Made by Gio Niel Yecyec</p>
    </div>
  )
}

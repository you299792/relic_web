import { useState } from 'react'
import { ChevronLeft, Pencil, Search, SearchX, Tag, Trash2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Empty from '../components/Empty'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import { useAuth } from '../context/AuthContext'
import { deleteTag, renameTag } from '../data/api'
import { useLibrary } from '../data/library'
import { isDeleted } from '../utils/trash'

const COLORS = ['#6366F1', '#F59E0B', '#10B981', '#EC4899', '#06B6D4', '#8B5CF6']
/** One tag always has the same color. */
const colorOf = (tag: string) => COLORS[[...tag].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length]

const SORTS = [
  { key: 'used', label: 'Most used' },
  { key: 'name', label: 'A to Z' },
] as const

const plural = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
const iconButton = 'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'

export default function Tags() {
  const { user } = useAuth()
  const { items, loading, error, reload } = useLibrary()
  const [params, setParams] = useSearchParams()
  const [failed, setFailed] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<(typeof SORTS)[number]['key']>('used')
  const dialog = useDialog()
  const selected = params.get('tag')

  const active = items.filter((i) => !isDeleted(i))
  const counts = new Map<string, number>()
  for (const item of active) for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  const most = Math.max(1, ...counts.values())
  const needle = query.trim().toLowerCase().replace(/^#/, '')
  const tags = [...counts]
    .filter(([tag]) => tag.toLowerCase().includes(needle))
    .sort((a, b) => (sort === 'used' ? b[1] - a[1] : 0) || a[0].localeCompare(b[0]))

  const change = async (action: () => Promise<void>) => {
    setFailed(null)
    let done = true
    try {
      await action()
    } catch (err) {
      console.error('Failed to change the tag:', err)
      setFailed('That didn’t work. Try again.')
      done = false
    }
    await reload()
    return done
  }

  const rename = async (tag: string) => {
    const typed = await dialog.prompt({ title: `Rename #${tag}`, message: 'Every item with this tag gets the new name.', label: 'Tag name', initial: tag, confirmLabel: 'Rename' })
    // Lowercase without "#", the same as when a tag is added to an item
    const next = typed?.toLowerCase().replace(/^#/, '').replace(/[,\s]+/g, '-')
    if (!user || !next || next === tag) return
    if (counts.has(next) && !(await dialog.confirm({ title: 'Merge tags?', message: `#${next} already exists. Items tagged #${tag} move into it.`, confirmLabel: 'Merge' }))) return
    // An open tag stays open under its new name
    if ((await change(() => renameTag(user.id, tag, next))) && selected === tag) setParams({ tag: next }, { replace: true })
  }

  const remove = async (tag: string) => {
    if (!(await dialog.confirm({ title: `Delete #${tag}?`, message: 'It’s removed from every item. The items are kept.', confirmLabel: 'Delete tag', danger: true }))) return
    if ((await change(() => deleteTag(tag))) && selected === tag) setParams({}, { replace: true })
  }

  const subtitle = loading || counts.size === 0 ? 'Label things to find them again.' : `${counts.size} ${counts.size === 1 ? 'tag' : 'tags'} across your archive`
  const problem = (error || failed) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>

  if (!loading && selected) {
    const color = colorOf(selected)
    const tagged = active.filter((i) => i.tags.includes(selected))
    const action =
      'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-bold'
    return (
      <>
        <header className={`${panel} mb-5 rounded-3xl p-5 sm:p-7`} style={{ backgroundImage: `linear-gradient(135deg, ${color}40, ${color}08 70%)` }}>
          <Link to="/tags" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-500">
            <ChevronLeft size={15} /> All tags
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl font-extrabold text-white" style={{ background: color }}>
              #
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <h1 className="break-words text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">{selected}</h1>
              <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{plural(tagged.length)}</p>
            </div>
            {counts.has(selected) && (
              <div className="flex gap-2">
                <button type="button" onClick={() => void rename(selected)} className={`${action} text-slate-700 dark:text-slate-200 hover:border-indigo-500`}>
                  <Pencil size={14} /> Rename
                </button>
                <button type="button" onClick={() => void remove(selected)} className={`${action} text-red-500 hover:border-red-500`}>
                  <Trash2 size={14} /> Delete tag
                </button>
              </div>
            )}
          </div>
        </header>
        {problem}
        {counts.size > 1 && (
          <nav aria-label="Other tags" className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {[...counts.keys()].sort((a, b) => a.localeCompare(b)).map((tag) => (
              <Link
                key={tag}
                to={`/tags?tag=${encodeURIComponent(tag)}`}
                replace
                aria-current={tag === selected ? 'page' : undefined}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                  tag === selected
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                #{tag}
              </Link>
            ))}
          </nav>
        )}
        <ItemGrid items={tagged} empty="No items have this tag." />
      </>
    )
  }

  return (
    <Page title="Tags" subtitle={subtitle}>
      {problem}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : counts.size === 0 ? (
        <Empty
          icon={Tag}
          action={
            <Link to="/items/new" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
              Save an item
            </Link>
          }
        >
          No tags yet. Add some when you save an item.
        </Empty>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className={`${panel} flex min-w-0 flex-1 basis-60 items-center gap-3 px-4 focus-within:border-indigo-500`}>
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                type="search"
                aria-label="Find a tag"
                placeholder="Find a tag"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none"
              />
            </div>
            <div className="flex gap-2">
              {SORTS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={sort === key}
                  onClick={() => setSort(key)}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
                    sort === key ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tags.length === 0 ? (
            <Empty icon={SearchX}>No tag matches “{query.trim()}”.</Empty>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
              {tags.map(([tag, count]) => {
                const color = colorOf(tag)
                return (
                  <li key={tag} className={`${panel} relative p-4 transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg`}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-extrabold" style={{ background: `${color}26`, color }}>
                        #
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-bold text-slate-900 dark:text-slate-100">
                          {/* Stretched over the whole card */}
                          <Link to={`/tags?tag=${encodeURIComponent(tag)}`} className="after:absolute after:inset-0">{tag}</Link>
                        </h2>
                        <p className="text-xs font-semibold text-slate-400">{plural(count)}</p>
                      </div>
                      <div className="relative z-10 flex shrink-0">
                        <button type="button" aria-label={`Rename #${tag}`} title="Rename" onClick={() => void rename(tag)} className={`${iconButton} hover:text-indigo-500`}>
                          <Pencil size={15} />
                        </button>
                        <button type="button" aria-label={`Delete #${tag}`} title="Delete" onClick={() => void remove(tag)} className={`${iconButton} hover:text-red-500`}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    {/* How it compares with the most used tag */}
                    <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className="h-full rounded-full" style={{ width: `${(count / most) * 100}%`, background: color }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </Page>
  )
}

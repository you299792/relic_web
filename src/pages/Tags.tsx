import { useState } from 'react'
import { Tag } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Empty from '../components/Empty'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { deleteTag, renameTag } from '../data/api'
import { useLibrary } from '../data/library'
import { isDeleted } from '../utils/trash'

export default function Tags() {
  const { user } = useAuth()
  const { items, loading, error, reload } = useLibrary()
  const [params, setParams] = useSearchParams()
  const [failed, setFailed] = useState<string | null>(null)
  const selected = params.get('tag')

  const active = items.filter((i) => !isDeleted(i))
  const counts = new Map<string, number>()
  for (const item of active) for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  const tags = [...counts].sort(([a], [b]) => a.localeCompare(b))

  const change = async (action: () => Promise<void>) => {
    setFailed(null)
    try {
      await action()
    } catch (err) {
      console.error('Failed to change the tag:', err)
      setFailed('That didn’t work. Try again.')
    }
    await reload()
  }

  const rename = (tag: string) => {
    // Lowercase without "#", the same as when a tag is added to an item
    const next = window.prompt(`Rename #${tag}`, tag)?.trim().toLowerCase().replace(/^#/, '').replace(/[,\s]+/g, '-')
    if (!user || !next || next === tag) return
    if (counts.has(next) && !window.confirm(`#${next} already exists. Merge #${tag} into it?`)) return
    void change(() => renameTag(user.id, tag, next))
  }

  const remove = (tag: string) => {
    if (window.confirm(`Remove #${tag} from every item? The items are kept.`)) void change(() => deleteTag(tag))
  }

  return (
    <Page title="Tags" subtitle="Rename or delete your tags.">
      {(error || failed) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : selected ? (
        <>
          <p className="mb-4 text-sm font-bold">
            <button type="button" onClick={() => setParams({})} className="cursor-pointer text-slate-500">All tags</button>
            <span className="ml-3 text-indigo-600 dark:text-indigo-400">#{selected}</span>
          </p>
          <ItemGrid items={active.filter((i) => i.tags.includes(selected))} empty="No items have this tag." />
        </>
      ) : tags.length === 0 ? (
        <Empty icon={Tag}>No tags yet. Add some when you save an item.</Empty>
      ) : (
        <ul className="max-w-xl divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {tags.map(([tag, count]) => (
            <li key={tag} className="flex items-center gap-4 px-4 py-3 text-sm">
              <Link to={`/tags?tag=${encodeURIComponent(tag)}`} className="min-w-0 flex-1 truncate font-bold text-indigo-600 dark:text-indigo-400">
                #{tag}
              </Link>
              <span className="text-xs font-semibold text-slate-400">{count}</span>
              <button type="button" onClick={() => rename(tag)} className="cursor-pointer font-bold text-slate-500">Rename</button>
              <button type="button" onClick={() => remove(tag)} className="cursor-pointer font-bold text-red-500">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}

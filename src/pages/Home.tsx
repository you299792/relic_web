import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import { isDeleted } from '../utils/trash'

export default function Home() {
  const { items, loading, error, reload } = useLibrary()

  return (
    <Page title="Home" subtitle="Your saved links, notes and files.">
      <Link
        to="/items/new"
        className="mb-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
      >
        <Plus size={16} /> New item
      </Link>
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
      ) : (
        <ItemGrid items={items.filter((item) => !isDeleted(item))} empty={error ? '' : 'Nothing saved yet.'} />
      )}
    </Page>
  )
}

import { EyeOff } from 'lucide-react'
import Empty from '../components/Empty'
import ItemGrid from '../components/ItemGrid'
import Page from '../components/Page'
import SortAndView, { useSortAndView } from '../components/SortAndView'
import { useLibrary } from '../data/library'
import { isHidden } from '../utils/hidden'
import { sortItems } from '../utils/sort'
import { isDeleted } from '../utils/trash'

export default function Hidden() {
  const { items, loading, error } = useLibrary()
  const controls = useSortAndView()
  const hidden = items.filter((i) => !isDeleted(i) && isHidden(i))

  return (
    <Page title="Hidden" subtitle="Kept off Home and out of folders until you unhide them.">
      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : hidden.length === 0 ? (
        <Empty icon={EyeOff}>Nothing is hidden. Choose “Hide” in an item’s ⋮ menu to set it aside without deleting it.</Empty>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {hidden.length} {hidden.length === 1 ? 'item' : 'items'}
            </p>
            <SortAndView {...controls} />
          </div>
          <ItemGrid items={sortItems(hidden, controls.sort)} layout={controls.view} empty="" />
        </>
      )}
    </Page>
  )
}

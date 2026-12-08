import { useSearchParams } from 'react-router-dom'
import FolderResults from '../components/FolderResults'
import Folders from '../components/Folders'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import { useSortAndView } from '../components/SortAndView'
import { activeCollections } from '../utils/trash'
import { isShown } from '../utils/hidden'

export default function Collections() {
  const { collections, items, loading, error } = useLibrary()
  const query = useSearchParams()[0].get('q')?.trim() ?? ''
  const { view } = useSortAndView()

  const folders = activeCollections(collections)
  const ids = new Set(folders.map((f) => f.id))
  const filed = items.filter((i) => i.collectionId && ids.has(i.collectionId) && isShown(i)).length
  const subtitle =
    loading || folders.length === 0
      ? 'Group what belongs together.'
      : `${folders.length} ${folders.length === 1 ? 'folder' : 'folders'} holding ${filed} ${filed === 1 ? 'item' : 'items'}`

  return (
    <Page title="Collections" subtitle={subtitle}>
      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading…</p> : query ? <FolderResults query={query} layout={view} /> : <Folders parentId={null} />}
    </Page>
  )
}

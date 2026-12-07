import Folders from '../components/Folders'
import Page from '../components/Page'
import { useLibrary } from '../data/library'
import { activeCollections, isDeleted } from '../utils/trash'

export default function Collections() {
  const { collections, items, loading, error } = useLibrary()

  const folders = activeCollections(collections)
  const ids = new Set(folders.map((f) => f.id))
  const filed = items.filter((i) => i.collectionId && ids.has(i.collectionId) && !isDeleted(i)).length
  const subtitle =
    loading || folders.length === 0
      ? 'Group what belongs together.'
      : `${folders.length} ${folders.length === 1 ? 'folder' : 'folders'} holding ${filed} ${filed === 1 ? 'item' : 'items'}`

  return (
    <Page title="Collections" subtitle={subtitle}>
      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading…</p> : <Folders parentId={null} />}
    </Page>
  )
}

import Folders from '../components/Folders'
import Page from '../components/Page'
import { useLibrary } from '../data/library'

export default function Collections() {
  const { loading, error } = useLibrary()

  return (
    <Page title="Collections" subtitle="Your folders.">
      {error && <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading…</p> : <Folders parentId={null} />}
    </Page>
  )
}

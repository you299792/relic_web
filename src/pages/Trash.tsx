import { useState } from 'react'
import { FileText, Folder, Trash2 } from 'lucide-react'
import Empty from '../components/Empty'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import { useLibrary } from '../data/library'
import { deleteFolderForever, deleteItemsForever, emptyTrash, restoreFolder, restoreItem } from '../data/trash'
import { daysLeft, isDeleted, trashedFolderRoots } from '../utils/trash'

interface Entry {
  id: string
  name: string
  detail: string
  folder: boolean
  deletedAt: string
  restore: () => Promise<void>
  remove: () => Promise<void>
}

export default function Trash() {
  const { items, collections, loading, error, reload } = useLibrary()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const dialog = useDialog()

  const folders = trashedFolderRoots(collections)
  const folderIds = new Set(folders.map((f) => f.id))
  const entries: Entry[] = [
    ...folders.map((folder) => {
      const count = items.filter((i) => i.deletedWith === folder.id).length
      return {
        id: folder.id,
        name: folder.name,
        detail: count ? `Folder with ${count} ${count === 1 ? 'item' : 'items'}` : 'Folder',
        folder: true,
        deletedAt: folder.deletedAt!,
        restore: () => restoreFolder(folder.id),
        remove: () => deleteFolderForever(folder.id, items),
      }
    }),
    // Items deleted along with a folder are part of that folder's entry
    ...items
      .filter((i) => isDeleted(i) && !(i.deletedWith && folderIds.has(i.deletedWith)))
      .map((item) => ({
        id: item.id,
        name: item.title,
        detail: item.category,
        folder: false,
        deletedAt: item.deletedAt!,
        restore: () => restoreItem(item.id),
        remove: () => deleteItemsForever([item.id]),
      })),
  ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setFailed(null)
    try {
      await action()
    } catch (err) {
      console.error('Recently Deleted failed:', err)
      setFailed('That didn’t work. Try again.')
    }
    await reload()
    setBusy(false)
  }

  const confirmRemove = async (entry: Entry) => {
    const sure = await dialog.confirm({ title: 'Delete for good?', message: `“${entry.name}” can’t be brought back.`, confirmLabel: 'Delete forever', danger: true })
    if (sure) await run(entry.remove)
  }

  const confirmEmpty = async () => {
    const sure = await dialog.confirm({ title: 'Empty Recently Deleted?', message: 'Everything here is deleted for good. This can’t be undone.', confirmLabel: 'Delete everything', danger: true })
    if (sure) await run(() => emptyTrash(items, collections))
  }

  return (
    <Page title="Recently Deleted" subtitle="Items are kept for 30 days.">
      {(error || failed) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : entries.length === 0 ? (
        <Empty icon={Trash2}>Nothing here. Deleted items stay for 30 days.</Empty>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={confirmEmpty} className="mb-4 cursor-pointer text-sm font-bold text-red-500 disabled:opacity-50">
            Empty Recently Deleted
          </button>
          <ul className="max-w-3xl divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {entries.map((entry) => {
              const days = daysLeft(entry.deletedAt, now)
              const Icon = entry.folder ? Folder : FileText
              return (
                <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
                  <Icon size={16} className="shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-slate-900 dark:text-slate-100">{entry.name}</span>
                    <span className="text-xs font-medium text-slate-400">
                      {entry.detail} · {days} {days === 1 ? 'day' : 'days'} left
                    </span>
                  </span>
                  <button type="button" disabled={busy} onClick={() => void run(entry.restore)} className="cursor-pointer font-bold text-indigo-600 dark:text-indigo-400 disabled:opacity-50">
                    Restore
                  </button>
                  <button type="button" disabled={busy} onClick={() => confirmRemove(entry)} className="cursor-pointer font-bold text-red-500 disabled:opacity-50">
                    Delete forever
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Page>
  )
}

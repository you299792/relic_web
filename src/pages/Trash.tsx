import { useEffect, useRef, useState } from 'react'
import { CircleCheck, FileText, Folder, Link as LinkIcon, Paperclip, RotateCcw, Trash2, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import Empty from '../components/Empty'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import { useLibrary } from '../data/library'
import { useSignedUrl } from '../data/files'
import { deleteFolderForever, deleteItemsForever, emptyTrash, restoreFolder, restoreItem } from '../data/trash'
import type { ItemCategory, RelicItem } from '../types/models'
import { formatBytes, getAttachments } from '../utils/attachments'
import { formatSavedAt } from '../utils/date'
import { daysLeft, isDeleted, RETENTION_DAYS, trashedFolderRoots } from '../utils/trash'
import { toWebUrl } from '../utils/url'

interface Entry {
  id: string
  name: string
  detail: string
  note?: string
  /** Null for a folder. */
  category: ItemCategory | null
  color: string
  deletedAt: string
  /** Where it is once restored. */
  home: string
  restore: () => Promise<void>
  remove: () => Promise<void>
  item?: RelicItem
}

const TYPES: Record<ItemCategory, { icon: LucideIcon; color: string; label: string }> = {
  link: { icon: LinkIcon, color: '#6366F1', label: 'Link' },
  note: { icon: FileText, color: '#F59E0B', label: 'Note' },
  file: { icon: Paperclip, color: '#10B981', label: 'File' },
}

const FILTERS = ['All', 'Items', 'Folders'] as const

function DeletedItemImage({ item }: { item: RelicItem }) {
  const imageAttachment = item.category === 'file'
    ? getAttachments(item).find((file) => file.mimeType?.startsWith('image/') && file.path)
    : undefined
  const path = item.thumbnailPath ?? (item.type === 'image' ? item.filePath : imageAttachment?.path)
  const storedImage = useSignedUrl(item.image ? null : path)
  const image = item.image || storedImage

  if (!image) return null
  return <img src={image} alt={`${item.title} preview`} className="mt-5 max-h-80 w-full rounded-2xl bg-slate-100 object-contain dark:bg-slate-800" />
}

export default function Trash() {
  const { items, collections, loading, error, reload } = useLibrary()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const [restored, setRestored] = useState<{ name: string; home: string } | null>(null)
  const [selectedItem, setSelectedItem] = useState<RelicItem | null>(null)
  const detailDialog = useRef<HTMLDialogElement>(null)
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
        category: null,
        color: folder.color,
        deletedAt: folder.deletedAt!,
        home: `/collections/${folder.id}`,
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
        detail: (TYPES[item.category] ?? TYPES.note).label,
        note: item.note,
        category: item.category,
        color: (TYPES[item.category] ?? TYPES.note).color,
        deletedAt: item.deletedAt!,
        home: `/items/${item.id}`,
        restore: () => restoreItem(item.id),
        remove: () => deleteItemsForever([item.id]),
        item,
      })),
  ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))

  const counts = {
    All: entries.length,
    Items: entries.filter((e) => e.category).length,
    Folders: entries.filter((e) => !e.category).length,
  }
  const shown = entries.filter((e) => filter === 'All' || (filter === 'Folders') === !e.category)
  const selectedEntry = selectedItem ? entries.find((entry) => entry.id === selectedItem.id) : undefined
  const selectedFolder = selectedItem?.collectionId ? collections.find((folder) => folder.id === selectedItem.collectionId) : undefined
  const selectedFiles = selectedItem?.category === 'file' ? getAttachments(selectedItem) : []

  useEffect(() => {
    if (!selectedItem) return
    const element = detailDialog.current
    if (!element) return
    if (!element.open) element.showModal()
    return () => {
      if (element.open) element.close()
    }
  }, [selectedItem])

  const run = async (action: () => Promise<void>) => {
    if (busy) return false
    setBusy(true)
    setFailed(null)
    setRestored(null)
    let done = true
    try {
      await action()
    } catch (err) {
      console.error('Recently Deleted failed:', err)
      setFailed('That didn’t work. Try again.')
      done = false
    }
    await reload()
    setBusy(false)
    return done
  }

  const restore = async (entry: Entry) => {
    if (await run(entry.restore)) {
      setRestored({ name: entry.name, home: entry.home })
      setSelectedItem(null)
    }
  }

  const confirmRemove = async (entry: Entry) => {
    const sure = await dialog.confirm({ title: 'Delete for good?', message: `“${entry.name}” can’t be brought back.`, confirmLabel: 'Delete forever', danger: true })
    if (sure && await run(entry.remove)) setSelectedItem(null)
  }

  const confirmEmpty = async () => {
    const sure = await dialog.confirm({ title: 'Empty Recently Deleted?', message: 'Everything here is deleted for good. This can’t be undone.', confirmLabel: 'Delete everything', danger: true })
    if (sure) await run(() => emptyTrash(items, collections))
  }

  const button = 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold disabled:cursor-default disabled:opacity-50'

  return (
    <Page title="Recently Deleted" subtitle={`Anything here is deleted for good after ${RETENTION_DAYS} days.`}>
      {(error || failed) && <p role="alert" className="mb-4 text-sm text-red-500">{failed ?? error}</p>}
      {restored && (
        <p role="status" className="mb-4 flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <CircleCheck size={17} className="shrink-0" />
          <span className="min-w-0 break-words">“{restored.name}” was restored.</span>
          <Link to={restored.home} className="ml-auto shrink-0 font-bold underline">Open it</Link>
        </p>
      )}
      {selectedItem && selectedEntry && (
        <dialog
          ref={detailDialog}
          aria-labelledby="deleted-item-title"
          onCancel={(event) => {
            event.preventDefault()
            setSelectedItem(null)
          }}
          onMouseDown={(event) => event.target === event.currentTarget && setSelectedItem(null)}
          className="m-auto max-h-[90vh] w-[min(38rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl backdrop:bg-slate-950/40"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{TYPES[selectedItem.category]?.label ?? 'Item'}</p>
              <h2 id="deleted-item-title" className="mt-1 break-words text-xl font-extrabold text-slate-900 dark:text-slate-50">{selectedItem.title}</h2>
            </div>
            <button type="button" aria-label="Close details" onClick={() => setSelectedItem(null)} className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <DeletedItemImage item={selectedItem} />
          <dl className="mt-5 grid gap-4 text-sm">
            {selectedItem.url && (
              <div>
                <dt className="font-semibold text-slate-400">Link</dt>
                <dd className="mt-1 break-all">
                  <a href={toWebUrl(selectedItem.url) ?? undefined} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline dark:text-indigo-300">
                    {selectedItem.url}
                  </a>
                </dd>
              </div>
            )}
            {selectedItem.source && <div><dt className="font-semibold text-slate-400">Source</dt><dd className="mt-1 break-words text-slate-700 dark:text-slate-300">{selectedItem.source}</dd></div>}
            {selectedItem.note && (
              <div>
                <dt className="font-semibold text-slate-400">Note</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words text-slate-700 dark:text-slate-300">{selectedItem.note}</dd>
              </div>
            )}
            {selectedFiles.length > 0 && (
              <div>
                <dt className="font-semibold text-slate-400">Files</dt>
                <dd className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                  {selectedFiles.map((file) => (
                    <p key={file.id}>{file.name}{file.size ? ` · ${formatBytes(file.size)}` : ''}</p>
                  ))}
                </dd>
              </div>
            )}
            {selectedItem.tags.length > 0 && (
              <div>
                <dt className="font-semibold text-slate-400">Tags</dt>
                <dd className="mt-1 break-words text-slate-700 dark:text-slate-300">{selectedItem.tags.map((tag) => `#${tag}`).join(', ')}</dd>
              </div>
            )}
            {selectedFolder && <div><dt className="font-semibold text-slate-400">Folder</dt><dd className="mt-1 text-slate-700 dark:text-slate-300">{selectedFolder.name}</dd></div>}
            <div className="grid grid-cols-2 gap-3">
              <div><dt className="font-semibold text-slate-400">Saved</dt><dd className="mt-1 text-slate-700 dark:text-slate-300">{formatSavedAt(selectedItem.createdAt)}</dd></div>
              <div><dt className="font-semibold text-slate-400">Deleted</dt><dd className="mt-1 text-slate-700 dark:text-slate-300">{formatSavedAt(selectedItem.deletedAt ?? '')}</dd></div>
            </div>
          </dl>
          {(failed || error) && <p role="alert" className="mt-4 text-sm text-red-500">{failed ?? error}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => void restore(selectedEntry)} className={`${button} bg-indigo-600 text-white hover:bg-indigo-700`}>
              <RotateCcw size={14} /> Restore
            </button>
            <button type="button" disabled={busy} onClick={() => void confirmRemove(selectedEntry)} className={`${button} text-red-500 hover:bg-red-500/10`}>
              Delete forever
            </button>
          </div>
        </dialog>
      )}
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : entries.length === 0 ? (
        <Empty icon={Trash2}>Nothing here. Deleted items stay for {RETENTION_DAYS} days.</Empty>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
                  filter === option ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {option} <span className={`ml-1 text-xs ${filter === option ? 'text-indigo-200' : 'text-slate-400'}`}>{counts[option]}</span>
              </button>
            ))}
            <button type="button" disabled={busy} onClick={() => void confirmEmpty()} className={`${button} ml-auto border border-red-500/40 text-red-500 hover:bg-red-500/10`}>
              <Trash2 size={15} /> Empty Recently Deleted
            </button>
          </div>

          {shown.length === 0 ? (
            <Empty icon={Trash2}>No deleted {filter.toLowerCase()}.</Empty>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-4">
              {shown.map((entry) => {
                const days = daysLeft(entry.deletedAt, now)
                const Icon = entry.category ? (TYPES[entry.category] ?? TYPES.note).icon : Folder
                // Redder as the day it goes for good gets closer
                const urgency = days <= 3 ? { bar: 'bg-red-500', text: 'text-red-500' } : days <= 7 ? { bar: 'bg-amber-500', text: 'text-amber-500' } : { bar: 'bg-slate-400', text: 'text-slate-400' }
                return (
                  <li key={entry.id} className="group relative flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    {entry.item && (
                      <button
                        type="button"
                        aria-label={`View details for ${entry.name}`}
                        onClick={() => setSelectedItem(entry.item ?? null)}
                        className="absolute inset-0 z-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                      />
                    )}
                    <div className={entry.item ? 'relative z-10 pointer-events-none flex items-start gap-3' : 'flex items-start gap-3'}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${entry.color}26`, color: entry.color }}>
                        <Icon size={20} />
                      </span>
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 break-words font-bold leading-snug text-slate-900 dark:text-slate-100">
                          {entry.name}
                        </h2>
                        <p className="mt-0.5 text-xs font-semibold text-slate-400">{entry.detail} · deleted {formatSavedAt(entry.deletedAt).replace(/^(Just|Yesterday)/, (word) => word.toLowerCase())}</p>
                      </div>
                    </div>
                    {entry.note && <p className={entry.item ? 'relative z-10 pointer-events-none mt-3 line-clamp-2 break-words text-sm text-slate-500 dark:text-slate-400' : 'mt-3 line-clamp-2 break-words text-sm text-slate-500 dark:text-slate-400'}>{entry.note}</p>}

                    <div className={entry.item ? 'relative z-10 pointer-events-none mt-auto pt-4' : 'mt-auto pt-4'}>
                      <p className={`mb-1.5 text-xs font-bold ${urgency.text}`}>{days} {days === 1 ? 'day' : 'days'} left</p>
                      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className={`h-full rounded-full ${urgency.bar}`} style={{ width: `${(days / RETENTION_DAYS) * 100}%` }} />
                      </div>
                      <div className="mt-4 flex gap-2">
                        <button type="button" disabled={busy} onClick={() => void restore(entry)} className={`${button} pointer-events-auto ${entry.item ? 'relative z-10' : ''} flex-1 bg-indigo-600 text-white hover:bg-indigo-700`}>
                          <RotateCcw size={14} /> Restore
                        </button>
                        <button type="button" disabled={busy} onClick={() => void confirmRemove(entry)} className={`${button} pointer-events-auto ${entry.item ? 'relative z-10' : ''} text-red-500 hover:bg-red-500/10`}>
                          Delete forever
                        </button>
                      </div>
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

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, FileText, Folder, Link as LinkIcon, ListChecks, Paperclip, RotateCcw, Trash2, X, type LucideIcon } from 'lucide-react'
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

interface DeletedImageSource {
  key: string
  path?: string
  url?: string
}

function DeletedItemPhoto({
  image,
  title,
  index,
  visible,
  more,
  onOpen,
  onResolved,
}: {
  image: DeletedImageSource
  title: string
  index: number
  visible: boolean
  more: number
  onOpen: () => void
  onResolved: (index: number, url: string | null) => void
}) {
  const storedImage = useSignedUrl(image.path)
  const src = image.url ?? storedImage

  useEffect(() => {
    onResolved(index, typeof src === 'string' ? src : null)
  }, [index, onResolved, src])

  if (!visible || !src) return null
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={more > 0 ? `View image ${index + 1}; ${more} more images` : `View image ${index + 1}`}
      className="group relative aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800"
    >
      <img src={src} alt={`${title} image ${index + 1}`} className="h-full w-full object-cover transition group-hover:scale-105" />
      {more > 0 && (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-3xl font-extrabold text-white">
          +{more}
        </span>
      )}
    </button>
  )
}

function DeletedItemImages({ item }: { item: RelicItem }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [resolvedUrls, setResolvedUrls] = useState<Record<number, string>>({})
  const viewer = useRef<HTMLDialogElement>(null)
  const imageFiles = item.category === 'file'
    ? getAttachments(item).filter((file) => file.mimeType?.startsWith('image/') && file.path)
    : []
  const imageUris = new Set(imageFiles.map((file) => file.uri))
  const images: DeletedImageSource[] = []

  if (item.image && !imageUris.has(item.image)) images.push({ key: item.image, url: item.image })
  for (const file of imageFiles) {
    if (file.path && !images.some((image) => image.path === file.path || image.key === file.path)) {
      images.push({ key: file.path, path: file.path })
    }
  }
  if (images.length === 0 && item.type === 'image' && item.filePath) {
    images.push({ key: item.filePath, path: item.filePath })
  }
  if (images.length === 0 && item.thumbnailPath) {
    images.push({ key: item.thumbnailPath, path: item.thumbnailPath })
  }

  const open = selectedIndex !== null
  const onResolved = useCallback((index: number, url: string | null) => {
    setResolvedUrls((current) => {
      if (url && current[index] === url) return current
      if (!url && !(index in current)) return current
      const next = { ...current }
      if (url) next[index] = url
      else delete next[index]
      return next
    })
  }, [])

  useEffect(() => {
    if (!open) return
    const element = viewer.current
    if (!element) return
    if (!element.open) element.showModal()
    return () => {
      if (element.open) element.close()
    }
  }, [open])

  if (images.length === 0) return null

  const move = (offset: number) => {
    setSelectedIndex((current) => current === null ? null : (current + offset + images.length) % images.length)
  }

  return (
    <>
      <div className={`grid gap-3 ${images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {images.map((image, index) => (
        <DeletedItemPhoto
          key={image.key}
          image={image}
          title={item.title}
          index={index}
          visible={index < 2}
          more={index === 1 ? images.length - 2 : 0}
          onOpen={() => setSelectedIndex(index === 1 && images.length > 2 ? 2 : index)}
          onResolved={onResolved}
        />
      ))}
      </div>
      {open && selectedIndex !== null && (
      <dialog
        ref={viewer}
        aria-label="Image viewer"
        onCancel={(event) => {
          event.preventDefault()
          setSelectedIndex(null)
        }}
        onMouseDown={(event) => event.target === event.currentTarget && setSelectedIndex(null)}
        className="m-0 h-[100dvh] w-screen max-h-none max-w-none border-0 bg-slate-950/95 p-0 text-white backdrop:bg-slate-950/80"
      >
        <div className="relative flex h-full w-full items-center justify-center p-4">
          <button type="button" aria-label="Close image viewer" onClick={() => setSelectedIndex(null)} className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 hover:bg-white/20">
            <X size={22} />
          </button>
          {images.length > 1 && (
            <>
              <button type="button" aria-label="Previous image" onClick={() => move(-1)} className="absolute left-3 z-10 rounded-full bg-white/10 p-2 hover:bg-white/20 sm:left-6">
                <ChevronLeft size={26} />
              </button>
              <button type="button" aria-label="Next image" onClick={() => move(1)} className="absolute right-3 z-10 rounded-full bg-white/10 p-2 hover:bg-white/20 sm:right-6">
                <ChevronRight size={26} />
              </button>
            </>
          )}
          {resolvedUrls[selectedIndex] ? (
            <img src={resolvedUrls[selectedIndex]} alt={`${item.title} image ${selectedIndex + 1} of ${images.length}`} className="max-h-full max-w-full object-contain" />
          ) : (
            <p className="text-sm text-white/70">Loading image…</p>
          )}
          <p className="absolute bottom-4 text-sm text-white/70">{selectedIndex + 1} / {images.length}</p>
        </div>
      </dialog>
      )}
    </>
  )
}

export default function Trash() {
  const { items, collections, loading, error, reload } = useLibrary()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const [restored, setRestored] = useState<{ name: string; home: string } | null>(null)
  const [bulkMessage, setBulkMessage] = useState<string | null>(null)
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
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
  const selectedEntries = shown.filter((entry) => selectedIds.has(entry.id))
  const allShownSelected = shown.length > 0 && selectedEntries.length === shown.length
  const selectedEntry = selectedItem ? entries.find((entry) => entry.id === selectedItem.id) : undefined
  const selectedFolder = selectedItem?.collectionId ? collections.find((folder) => folder.id === selectedItem.collectionId) : undefined
  const selectedFiles = selectedItem?.category === 'file' ? getAttachments(selectedItem) : []
  const selectedType = selectedItem ? TYPES[selectedItem.category] : undefined
  const SelectedTypeIcon = selectedType?.icon ?? FileText
  const selectedDaysLeft = selectedEntry ? daysLeft(selectedEntry.deletedAt, now) : 0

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
    setBulkMessage(null)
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

  const runBatch = async (targets: Entry[], action: 'restore' | 'delete') => {
    if (busy || targets.length === 0) return
    setBusy(true)
    setFailed(null)
    setBulkMessage(null)
    setRestored(null)
    const failedEntries: Entry[] = []
    let completed = 0

    for (const entry of targets) {
      try {
        await (action === 'restore' ? entry.restore() : entry.remove())
        completed += 1
      } catch (err) {
        console.error(`Recently Deleted bulk ${action} failed for "${entry.name}":`, err)
        failedEntries.push(entry)
      }
    }

    await reload()
    setBusy(false)
    setSelectedIds(new Set(failedEntries.map((entry) => entry.id)))
    setSelectionMode(failedEntries.length > 0)
    if (failedEntries.length > 0) {
      setFailed(`Couldn’t ${action === 'restore' ? 'restore' : 'delete'} ${failedEntries.length} of ${targets.length} entries. Failed entries remain selected so you can retry.`)
    } else {
      const verb = action === 'restore' ? 'restored' : 'deleted forever'
      setBulkMessage(`${completed} ${completed === 1 ? 'entry' : 'entries'} ${verb}.`)
    }
  }

  const toggleSelection = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const restoreAll = () => runBatch(entries, 'restore')
  const restoreSelected = () => runBatch(selectedEntries, 'restore')

  const deleteSelected = async () => {
    if (selectedEntries.length === 0) return
    const sure = await dialog.confirm({
      title: `Delete ${selectedEntries.length} ${selectedEntries.length === 1 ? 'entry' : 'entries'} forever?`,
      message: 'These entries can’t be brought back.',
      confirmLabel: 'Delete forever',
      danger: true,
      blurBackdrop: false,
    })
    if (sure) await runBatch(selectedEntries, 'delete')
  }

  const restore = async (entry: Entry) => {
    if (await run(entry.restore)) {
      setRestored({ name: entry.name, home: entry.home })
      setSelectedItem(null)
      setSelectedIds((current) => {
        const next = new Set(current)
        next.delete(entry.id)
        return next
      })
    }
  }

  const confirmRemove = async (entry: Entry) => {
    const sure = await dialog.confirm({ title: 'Delete for good?', message: `“${entry.name}” can’t be brought back.`, confirmLabel: 'Delete forever', danger: true, blurBackdrop: false })
    if (sure && await run(entry.remove)) {
      setSelectedItem(null)
      setSelectedIds((current) => {
        const next = new Set(current)
        next.delete(entry.id)
        return next
      })
    }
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
      {bulkMessage && (
        <p role="status" className="mb-4 flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <CircleCheck size={17} className="shrink-0" />
          {bulkMessage}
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
          className="m-auto max-h-[calc(100dvh-1rem)] w-[min(48rem,calc(100vw-1rem))] overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-700 shadow-2xl backdrop:bg-slate-950/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <div className="flex max-h-[calc(100dvh-1rem)] flex-col">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                    style={{ backgroundColor: `${selectedType?.color ?? '#6366F1'}20`, color: selectedType?.color ?? '#6366F1' }}
                  >
                    <SelectedTypeIcon size={13} />
                    {selectedType?.label ?? 'Item'}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${selectedDaysLeft <= 3 ? 'bg-red-500/10 text-red-500' : selectedDaysLeft <= 7 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {selectedDaysLeft} {selectedDaysLeft === 1 ? 'day' : 'days'} left
                  </span>
                </div>
                <h2 id="deleted-item-title" className="mt-2 break-words text-xl font-extrabold leading-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
                  {selectedItem.title}
                </h2>
              </div>
              <button type="button" aria-label="Close details" onClick={() => setSelectedItem(null)} className="shrink-0 cursor-pointer rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100">
                <X size={18} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(15rem,0.8fr)]">
                <section className="min-w-0 space-y-4" aria-label="Item content">
                  <DeletedItemImages item={selectedItem} />
                  {selectedItem.url && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">Link</p>
                      <a href={toWebUrl(selectedItem.url) ?? undefined} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
                        {selectedItem.url}
                      </a>
                      {selectedItem.source && <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{selectedItem.source}</p>}
                    </div>
                  )}
                  {selectedItem.note && (
                    <div className={`rounded-2xl border p-4 ${selectedItem.category === 'note' ? 'border-amber-200 bg-amber-50 dark:border-amber-400/25 dark:bg-amber-400/10' : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50'}`}>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Note</h3>
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">{selectedItem.note}</p>
                    </div>
                  )}
                  {selectedFiles.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Files</h3>
                      <ul className="space-y-2">
                        {selectedFiles.map((file) => (
                          <li key={file.id} className="flex min-w-0 items-center justify-between gap-3 text-sm">
                            <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{file.name}</span>
                            {file.size ? <span className="shrink-0 text-xs text-slate-400">{formatBytes(file.size)}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>

                <aside className="space-y-4">
                  <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                    <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">Details</h3>
                    <dl className="space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="shrink-0 text-slate-400">Saved</dt>
                        <dd className="text-right font-semibold text-slate-700 dark:text-slate-200">{formatSavedAt(selectedItem.createdAt)}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="shrink-0 text-slate-400">Deleted</dt>
                        <dd className="text-right font-semibold text-slate-700 dark:text-slate-200">{formatSavedAt(selectedItem.deletedAt ?? '')}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="shrink-0 text-slate-400">Folder</dt>
                        <dd className="text-right font-semibold text-slate-700 dark:text-slate-200">{selectedFolder?.name ?? 'None'}</dd>
                      </div>
                    </dl>
                  </section>
                  {selectedItem.tags.length > 0 && (
                    <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">Tags</h3>
                      <ul className="flex flex-wrap gap-2">
                        {selectedItem.tags.map((tag) => (
                          <li key={tag} className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">#{tag}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </aside>
              </div>
            </div>
            <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              {failed || error
                ? <p role="alert" className="text-sm text-red-500">{failed ?? error}</p>
                : <p className="text-xs text-slate-400">Deleted items are removed after {RETENTION_DAYS} days.</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button type="button" disabled={busy} onClick={() => void confirmRemove(selectedEntry)} className={`${button} border border-red-500/40 text-red-500 hover:bg-red-500/10`}>
                  Delete forever
                </button>
                <button type="button" disabled={busy} onClick={() => void restore(selectedEntry)} className={`${button} bg-indigo-600 text-white hover:bg-indigo-700`}>
                  <RotateCcw size={14} /> Restore
                </button>
              </div>
            </footer>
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
                onClick={() => {
                  setFilter(option)
                  setSelectedIds(new Set())
                }}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                  filter === option ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {option} <span className={`ml-1 text-xs ${filter === option ? 'text-indigo-200' : 'text-slate-400'}`}>{counts[option]}</span>
              </button>
            ))}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              {selectionMode ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setSelectedIds(allShownSelected ? new Set() : new Set(shown.map((entry) => entry.id)))}
                    className={`${button} border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800`}
                  >
                    <Check size={15} /> {allShownSelected ? 'Clear selection' : 'Select all'}
                  </button>
                  <span className="px-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{selectedEntries.length} selected</span>
                  <button type="button" disabled={busy || selectedEntries.length === 0} onClick={() => void restoreSelected()} className={`${button} bg-indigo-600 text-white hover:bg-indigo-700`}>
                    <RotateCcw size={15} /> Restore selected
                  </button>
                  <button type="button" disabled={busy || selectedEntries.length === 0} onClick={() => void deleteSelected()} className={`${button} border border-red-500/40 text-red-500 hover:bg-red-500/10`}>
                    Delete selected
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setSelectionMode(false)
                      setSelectedIds(new Set())
                    }}
                    aria-label="Cancel selection"
                    className="cursor-pointer rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button type="button" disabled={busy} onClick={() => void restoreAll()} className={`${button} bg-indigo-600 text-white hover:bg-indigo-700`}>
                    <RotateCcw size={15} /> Restore all
                  </button>
                  <button type="button" onClick={() => setSelectionMode(true)} className={`${button} border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800`}>
                    <ListChecks size={15} /> Select items
                  </button>
                </>
              )}
              <button type="button" disabled={busy} onClick={() => void confirmEmpty()} className={`${button} border border-red-500/40 text-red-500 transition-colors hover:bg-red-500/10`}>
                <Trash2 size={15} /> Empty Recently Deleted
              </button>
            </div>
          </div>

          {shown.length === 0 ? (
            <Empty icon={Trash2}>No deleted {filter.toLowerCase()}.</Empty>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-4">
              {shown.map((entry) => {
                const days = daysLeft(entry.deletedAt, now)
                const Icon = entry.category ? (TYPES[entry.category] ?? TYPES.note).icon : Folder
                const urgency = days <= 3
                  ? 'bg-red-500/10 text-red-500'
                  : days <= 7
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                return (
                  <li key={entry.id} className={`group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition duration-150 dark:border-slate-800 dark:bg-slate-900 ${(entry.item || selectionMode) ? 'hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-lg focus-within:ring-4 focus-within:ring-indigo-500/30' : ''} ${selectionMode && selectedIds.has(entry.id) ? 'border-indigo-500 ring-2 ring-indigo-500/30' : ''}`}>
                    {(entry.item || selectionMode) && (
                      <button
                        type="button"
                        aria-label={selectionMode ? `${selectedIds.has(entry.id) ? 'Deselect' : 'Select'} ${entry.name}` : `View details for ${entry.name}`}
                        aria-pressed={selectionMode ? selectedIds.has(entry.id) : undefined}
                        onClick={() => selectionMode ? toggleSelection(entry.id) : entry.item && setSelectedItem(entry.item)}
                        className="absolute inset-0 z-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                      />
                    )}
                    {selectionMode && (
                      <input
                        type="checkbox"
                        checked={selectedIds.has(entry.id)}
                        onChange={() => toggleSelection(entry.id)}
                        aria-label={`Select ${entry.name}`}
                        className="pointer-events-auto absolute right-4 top-4 z-20 h-4 w-4 cursor-pointer accent-indigo-600"
                      />
                    )}
                    <div className={(entry.item || selectionMode) ? 'relative z-10 pointer-events-none flex items-start gap-3' : 'flex items-start gap-3'}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${entry.color}26`, color: entry.color }}>
                        <Icon size={20} />
                      </span>
                      <div className={`min-w-0 ${(entry.item || selectionMode) ? 'pr-6' : ''}`}>
                        <h2 className="line-clamp-2 break-words font-bold leading-snug text-slate-900 dark:text-slate-100">
                          {entry.name}
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          {entry.category && <span className="font-bold" style={{ color: entry.color }}>{entry.detail}</span>}
                          {entry.category && <span className="mx-1.5">·</span>}
                          {!entry.category && <span className="font-semibold">{entry.detail}</span>}
                          {!entry.category && <span className="mx-1.5">·</span>}
                          Deleted {formatSavedAt(entry.deletedAt).replace(/^(Just|Yesterday)/, (word) => word.toLowerCase())}
                        </p>
                      </div>
                    </div>
                    {entry.note && <p className={(entry.item || selectionMode) ? 'relative z-10 pointer-events-none mt-3 line-clamp-2 break-words text-sm text-slate-500 dark:text-slate-400' : 'mt-3 line-clamp-2 break-words text-sm text-slate-500 dark:text-slate-400'}>{entry.note}</p>}

                    <div className={(entry.item || selectionMode) ? 'relative z-10 pointer-events-none mt-auto pt-4' : 'mt-auto pt-4'}>
                      <div className="mb-3 flex items-center">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${urgency}`}>
                          <Clock3 size={13} />
                          {days} {days === 1 ? 'day' : 'days'} left
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} onClick={() => void restore(entry)} className={`${button} pointer-events-auto ${(entry.item || selectionMode) ? 'relative z-10' : ''} flex-1 bg-indigo-600 text-white transition-colors hover:bg-indigo-700`}>
                          <RotateCcw size={14} /> Restore
                        </button>
                        <button type="button" disabled={busy} onClick={() => void confirmRemove(entry)} className={`${button} pointer-events-auto ${(entry.item || selectionMode) ? 'relative z-10' : ''} border border-red-500/30 text-red-500 transition-colors hover:bg-red-500/10`}>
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

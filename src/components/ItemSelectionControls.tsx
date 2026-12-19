import { useState } from 'react'
import { Check, CheckSquare, Eye, EyeOff, FolderInput, Square, Trash2, X } from 'lucide-react'
import { moveItems, setHiddenItems, trashItems } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { folderTree } from '../utils/folders'
import { activeCollections } from '../utils/trash'
import { useDialog } from './Dialog'

const NO_FOLDER = '__none__'
const button =
  'inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 transition hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 disabled:cursor-not-allowed disabled:opacity-40'

export default function ItemSelectionControls({
  items,
  selectedIds,
  selecting,
  onBusyChange,
  onToggleSelection,
  onSelectAll,
  onClear,
}: {
  items: RelicItem[]
  selectedIds: Set<string>
  selecting: boolean
  onBusyChange: (busy: boolean) => void
  onToggleSelection: () => void
  onSelectAll: () => void
  onClear: () => void
}) {
  const { collections, canHide, reload } = useLibrary()
  const dialog = useDialog()
  const [destination, setDestination] = useState('')
  const [busy, setBusy] = useState(false)
  const selected = items.filter((item) => selectedIds.has(item.id))
  const allSelected = items.length > 0 && selected.length === items.length
  const allHidden = selected.length > 0 && selected.every((item) => !!item.hiddenAt)
  const someHidden = selected.some((item) => !!item.hiddenAt)
  const folderOptions = folderTree(activeCollections(collections))
  const destinationId = destination === NO_FOLDER ? null : destination
  const alreadyInDestination = selected.length > 0 && selected.every((item) => (item.collectionId ?? null) === destinationId)

  const apply = async (problem: string, action: () => Promise<void>) => {
    setBusy(true)
    onBusyChange(true)
    try {
      await action()
      await reload()
      onClear()
      setDestination('')
    } catch (err) {
      console.error(problem, err)
      await dialog.notify(problem, 'Check your connection and try again.')
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }

  const remove = async () => {
    if (selected.length === 0) return
    const count = selected.length
    setBusy(true)
    onBusyChange(true)
    try {
      const confirmed = await dialog.confirm({
        title: `Delete ${count} ${count === 1 ? 'item' : 'items'}?`,
        message: 'They’ll be moved to Recently Deleted and can be restored for 30 days.',
        confirmLabel: 'Delete items',
        danger: true,
      })
      if (!confirmed) return
      await trashItems(selected.map((item) => item.id))
      await reload()
      onClear()
      setDestination('')
    } catch (err) {
      console.error('Couldn’t delete the selected items', err)
      await dialog.notify('Couldn’t delete the selected items', 'Check your connection and try again.')
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }

  if (items.length === 0) return null

  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label={selecting ? 'Exit selection mode' : 'Select items'}
          aria-pressed={selecting}
          title={selecting ? 'Exit selection mode' : 'Select items'}
          disabled={busy}
          onClick={onToggleSelection}
          className={`${button} ${selecting ? 'border-indigo-500 text-indigo-600 dark:text-indigo-300' : ''}`}
        >
          <CheckSquare size={16} />
          <span>{selecting ? 'Selecting' : 'Select'}</span>
        </button>
        {selecting && (
          <>
            <span aria-live="polite" className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {selected.length} selected
            </span>
            <button type="button" disabled={busy} onClick={onSelectAll} className={button}>
              {allSelected ? <Check size={15} /> : <Square size={15} />}
              {allSelected ? 'Deselect all' : 'Select all'}
            </button>
            {selected.length > 0 && (
              <div role="toolbar" aria-label="Selected item actions" className="flex w-full flex-wrap items-center gap-2 pt-1">
                <label className="flex min-h-9 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <FolderInput size={16} className="shrink-0" />
                  <span className="sr-only">Move selected items to folder</span>
                  <select
                    aria-label="Move selected items to folder"
                    value={destination}
                    disabled={busy}
                    onChange={(event) => setDestination(event.target.value)}
                    className="max-w-48 cursor-pointer bg-transparent py-2 outline-none"
                  >
                    <option value="" disabled>Move to folder…</option>
                    <option value={NO_FOLDER}>No folder</option>
                    {folderOptions.map(({ folder, depth }) => (
                      <option key={folder.id} value={folder.id}>
                        {'\u00a0'.repeat(depth * 2)}{folder.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={busy || !destination || alreadyInDestination}
                  onClick={() => void apply('Couldn’t move the selected items', () => moveItems(selected.map((item) => item.id), destinationId))}
                  className={button}
                >
                  <FolderInput size={15} /> Move
                </button>
                {canHide && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void apply(allHidden ? 'Couldn’t unhide the selected items' : 'Couldn’t hide the selected items', () => setHiddenItems(selected.map((item) => item.id), !allHidden))}
                    className={button}
                  >
                    {allHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                    {allHidden ? 'Unhide' : 'Hide'}
                  </button>
                )}
                {canHide && someHidden && !allHidden && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void apply('Couldn’t unhide the selected items', () => setHiddenItems(selected.filter((item) => item.hiddenAt).map((item) => item.id), false))}
                    className={button}
                  >
                    <Eye size={15} /> Unhide
                  </button>
                )}
                <button type="button" disabled={busy} onClick={() => void remove()} className={`${button} text-red-600 dark:text-red-400 hover:border-red-500 hover:text-red-600`}>
                  <Trash2 size={15} /> Delete
                </button>
                <button type="button" disabled={busy} onClick={onToggleSelection} className={`${button} ml-auto`}>
                  <X size={15} /> Cancel
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

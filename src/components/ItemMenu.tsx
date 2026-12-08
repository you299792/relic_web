import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, Folder, FolderInput, MoreHorizontal, Pencil, Trash2, X, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { trashItem, updateItem } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { folderTree } from '../utils/folders'
import { activeCollections } from '../utils/trash'
import { useDialog } from './Dialog'

type View = 'actions' | 'folders' | 'delete'

const row = 'flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 text-left text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800'

function Action({ icon: Icon, label, danger, onClick }: { icon: LucideIcon; label: string; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${row} ${danger ? 'text-red-500' : 'text-slate-800 dark:text-slate-100'}`}>
      <span className={`flex h-9 w-9 items-center justify-center rounded-full ${danger ? 'bg-red-500/15' : 'bg-indigo-500/15 text-indigo-500'}`}>
        <Icon size={17} />
      </span>
      {label}
    </button>
  )
}

function Sheet({ item, onClose }: { item: RelicItem; onClose: () => void }) {
  const { user } = useAuth()
  const { collections, reload } = useLibrary()
  const dialogs = useDialog()
  const navigate = useNavigate()
  const sheet = useRef<HTMLDialogElement>(null)
  const [view, setView] = useState<View>('actions')
  const [busy, setBusy] = useState(false)
  const active = activeCollections(collections)
  const folders = folderTree(active)
  // An item whose folder was deleted counts as having none
  const current = active.some((f) => f.id === item.collectionId) ? item.collectionId! : null

  useEffect(() => {
    const element = sheet.current!
    if (!element.open) element.showModal()
    return () => element.close()
  }, [])

  const change = async (write: () => Promise<unknown>, problem: string) => {
    setBusy(true)
    try {
      await write()
      await reload()
      onClose()
    } catch (err) {
      console.error(problem, err)
      onClose()
      void dialogs.notify(problem, 'Check your connection and try again.')
    }
  }

  const move = (folderId: string | null) => {
    if (folderId === current) return onClose()
    void change(() => updateItem(user!.id, item.id, { collectionId: folderId }), 'Couldn’t move the item')
  }

  return (
    <dialog
      ref={sheet}
      aria-label={`Options for ${item.title}`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A press on the dimmed background
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-4">
        <div className="mb-2 flex items-center gap-2 px-2">
          {view === 'folders' && (
            <button type="button" aria-label="Back" onClick={() => setView('actions')} className="-ml-1 cursor-pointer text-slate-400">
              <ChevronLeft size={18} />
            </button>
          )}
          <p className="min-w-0 flex-1 truncate text-[11px] font-extrabold tracking-widest text-slate-400 uppercase">
            {view === 'folders' ? 'Move to folder' : item.title}
          </p>
          <button type="button" aria-label="Close" onClick={onClose} className="cursor-pointer text-slate-400">
            <X size={17} />
          </button>
        </div>

        {view === 'actions' && (
          <>
            <Action icon={Pencil} label="Edit" onClick={() => navigate(`/items/${item.id}`, { state: { edit: true } })} />
            <Action icon={FolderInput} label="Move to folder" onClick={() => setView('folders')} />
            <Action icon={Trash2} label="Delete" danger onClick={() => setView('delete')} />
          </>
        )}

        {view === 'folders' && (
          <fieldset disabled={busy} className="max-h-[50vh] overflow-y-auto">
            {[{ folder: null, depth: 0 }, ...folders].map(({ folder, depth }) => (
              <button
                key={folder?.id ?? 'none'}
                type="button"
                aria-pressed={(folder?.id ?? null) === current}
                onClick={() => move(folder?.id ?? null)}
                className={`${row} text-slate-800 dark:text-slate-100`}
                style={{ paddingLeft: `${0.5 + depth * 1.25}rem` }}
              >
                <Folder size={18} className={folder ? 'shrink-0' : 'shrink-0 text-slate-400'} color={folder?.color} fill={folder?.color ?? 'none'} />
                <span className="min-w-0 flex-1 truncate">{folder?.name ?? 'No folder'}</span>
                {(folder?.id ?? null) === current && <Check size={17} className="shrink-0 text-indigo-500" />}
              </button>
            ))}
            {folders.length === 0 && <p className="px-2 py-3 text-sm text-slate-400">No folders yet. Create one under Collections.</p>}
          </fieldset>
        )}

        {view === 'delete' && (
          <div className="px-2 pb-1">
            <p className="text-lg font-extrabold text-slate-900 dark:text-slate-50">Delete this item?</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              It moves to Recently Deleted, where it’s kept for 30 days.
            </p>
            <div className="mt-5 flex justify-end gap-2 text-sm font-bold">
              <button type="button" autoFocus onClick={() => setView('actions')} className="cursor-pointer rounded-xl px-4 py-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void change(() => trashItem(item.id), 'Couldn’t delete the item')}
                className="cursor-pointer rounded-xl bg-red-500 px-4 py-2.5 text-white hover:bg-red-600 disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}

/** The "⋯" on a card: edit, move to a folder or delete without opening the item. */
export default function ItemMenu({ item, className }: { item: RelicItem; className: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-label="Item options" title="Item options" onClick={() => setOpen(true)} className={className}>
        <MoreHorizontal size={16} />
      </button>
      {/* Outside the card, which would otherwise clip and move it */}
      {open && createPortal(<Sheet item={item} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

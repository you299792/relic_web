import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Folder, FolderInput, FolderMinus, Pencil, Trash2, Waypoints } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { setHidden, trashItem, updateItem } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { folderTree } from '../utils/folders'
import { activeCollections } from '../utils/trash'
import { useDialog } from './Dialog'
import Dropdown, { Divider, Entry, Panel } from './Dropdown'
import RelateItems from './RelateItems'

/** `onClose(true)` hands the keyboard back to the button. */
function Menu({ item, anchor, onClose, onRelate }: { item: RelicItem; anchor: DOMRect; onClose: (refocus?: boolean) => void; onRelate: () => void }) {
  const { user } = useAuth()
  const { collections, canHide, reload } = useLibrary()
  const dialogs = useDialog()
  const navigate = useNavigate()
  /** Where the side menu hangs from; null while it is shut. */
  const [folderRow, setFolderRow] = useState<DOMRect | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const active = activeCollections(collections)
  const folders = folderTree(active)
  // An item whose folder was deleted counts as having none
  const current = active.some((f) => f.id === item.collectionId) ? item.collectionId! : null
  // On a narrow screen there is no room beside the menu, so the folders replace it
  const narrow = window.innerWidth < 560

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

  const folderList = (
    <fieldset disabled={busy} className="max-h-72 overflow-y-auto">
      {[{ folder: null, depth: 0 }, ...folders].map(({ folder, depth }) => (
        <Entry
          key={folder?.id ?? 'none'}
          aria-pressed={(folder?.id ?? null) === current}
          onClick={() => move(folder?.id ?? null)}
          style={{ paddingLeft: `${1 + depth}rem` }}
        >
          <Folder size={17} className={folder ? 'shrink-0' : 'shrink-0 text-slate-400'} color={folder?.color} fill={folder?.color ?? 'none'} />
          <span className="min-w-0 flex-1 truncate">{folder?.name ?? 'No folder'}</span>
          {(folder?.id ?? null) === current && <Check size={16} className="shrink-0 text-indigo-500" />}
        </Entry>
      ))}
      {folders.length === 0 && <p className="px-4 py-2 text-xs text-slate-400">No folders yet. Create one under Collections.</p>}
    </fieldset>
  )

  return (
    <>
      <Panel anchor={anchor} label={`Options for ${item.title}`} role={confirming ? 'dialog' : 'menu'}>
        {confirming ? (
          <div className="px-4 py-2">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50">Delete this item?</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">It’s kept in Recently Deleted for 30 days.</p>
            <div className="mt-3 flex justify-end gap-2 text-xs font-bold">
              <button type="button" autoFocus onClick={() => setConfirming(false)} className="cursor-pointer rounded-lg px-3 py-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void change(() => trashItem(item.id), 'Couldn’t delete the item')}
                className="cursor-pointer rounded-lg bg-red-500 px-3 py-2 text-white hover:bg-red-600 disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>
        ) : narrow && folderRow ? (
          <>
            <Entry icon={ChevronLeft} onClick={() => setFolderRow(null)}>
              Move to folder
            </Entry>
            <Divider />
            {folderList}
          </>
        ) : (
          <>
            <Entry icon={Pencil} onClick={() => navigate(`/items/${item.id}`, { state: { edit: true } })} onPointerEnter={() => setFolderRow(null)}>
              Edit
            </Entry>
            <Entry
              icon={FolderInput}
              aria-haspopup="menu"
              aria-expanded={!!folderRow}
              onClick={(e) => setFolderRow(e.currentTarget.getBoundingClientRect())}
              onPointerEnter={(e) => !narrow && setFolderRow(e.currentTarget.getBoundingClientRect())}
              onKeyDown={(e) => e.key === 'ArrowRight' && setFolderRow(e.currentTarget.getBoundingClientRect())}
              className={folderRow ? 'bg-slate-100 dark:bg-slate-700' : ''}
            >
              <span className="flex-1">Move to folder</span>
              <ChevronRight size={15} className="text-slate-400" />
            </Entry>
            {current && (
              <Entry icon={FolderMinus} disabled={busy} onClick={() => move(null)} onPointerEnter={() => setFolderRow(null)}>
                Remove from folder
              </Entry>
            )}
            <Entry
              icon={Waypoints}
              onClick={() => {
                onClose()
                onRelate()
              }}
              onPointerEnter={() => setFolderRow(null)}
            >
              Add related items
            </Entry>
            {canHide && (
              <Entry
                icon={item.hiddenAt ? Eye : EyeOff}
                disabled={busy}
                onClick={() => void change(() => setHidden(item.id, !item.hiddenAt), item.hiddenAt ? 'Couldn’t unhide the item' : 'Couldn’t hide the item')}
                onPointerEnter={() => setFolderRow(null)}
              >
                {item.hiddenAt ? 'Unhide' : 'Hide'}
              </Entry>
            )}
            <Divider />
            <Entry icon={Trash2} danger onClick={() => setConfirming(true)} onPointerEnter={() => setFolderRow(null)}>
              Delete
            </Entry>
          </>
        )}
      </Panel>

      {!narrow && folderRow && !confirming && (
        <Panel anchor={folderRow} side label="Move to folder">
          {folderList}
        </Panel>
      )}
    </>
  )
}

/** The "⋮" on a card: edit, move to a folder, relate or delete without opening the item. */
export default function ItemMenu({ item, className }: { item: RelicItem; className: string }) {
  // Kept here rather than in the menu, which closes as the picker opens
  const [relating, setRelating] = useState(false)
  return (
    <>
      <Dropdown label="Item options" className={className}>
        {(anchor, close) => <Menu item={item} anchor={anchor} onClose={close} onRelate={() => setRelating(true)} />}
      </Dropdown>
      {relating && <RelateItems item={item} onClose={() => setRelating(false)} />}
    </>
  )
}

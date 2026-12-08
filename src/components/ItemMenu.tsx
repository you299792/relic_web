import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, ChevronRight, Folder, FolderInput, FolderMinus, MoreVertical, Pencil, Trash2, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { trashItem, updateItem } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { folderTree } from '../utils/folders'
import { activeCollections } from '../utils/trash'
import { useDialog } from './Dialog'

/** Space kept between a menu and the edge of the window. */
const EDGE = 8

const clamp = (value: number, size: number, room: number) => Math.max(EDGE, Math.min(value, room - size - EDGE))

/** Arrow keys move between the entries. */
function arrows(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  const entries = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const next = entries.indexOf(document.activeElement as HTMLButtonElement) + (e.key === 'ArrowDown' ? 1 : -1)
  entries[(next + entries.length) % entries.length]?.focus()
}

/** A floating box beside `anchor`: under it for the menu, next to it for a side menu. Kept inside the window. */
function Panel({ anchor, side, label, role = 'menu', ref, children }: { anchor: DOMRect; side?: boolean; label: string; role?: string; ref?: Ref<HTMLDivElement>; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null)

  // Placed before it is seen, and again whenever what it holds changes size
  useLayoutEffect(() => {
    const element = box.current!
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = element
      const room = { width: document.documentElement.clientWidth, height: window.innerHeight }
      let left: number
      let top: number
      if (side) {
        left = anchor.right + width + EDGE <= room.width ? anchor.right : anchor.left - width
        top = anchor.top - 6
      } else {
        // Opens rightwards from the button, or leftwards when that would leave the window
        left = anchor.left + width + EDGE <= room.width ? anchor.left : anchor.right - width
        const under = anchor.bottom + 4
        top = under + height + EDGE <= room.height ? under : anchor.top - height - 4
      }
      setPlace({ left: clamp(left, width, room.width), top: clamp(top, height, room.height) })
    }
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    return () => watcher.disconnect()
  }, [anchor, side])

  // Starts on the first entry, so the keyboard can carry on
  const placed = !!place
  useEffect(() => {
    if (placed && !side) box.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [placed, side])

  return (
    <div
      ref={(element) => {
        box.current = element
        if (typeof ref === 'function') ref(element)
        else if (ref) ref.current = element
      }}
      role={role}
      aria-label={label}
      onKeyDown={arrows}
      style={place ?? { left: 0, top: 0, visibility: 'hidden' }}
      className="fixed z-50 max-h-[calc(100vh-1rem)] w-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1.5 shadow-xl shadow-slate-950/20 dark:shadow-black/50"
    >
      {children}
    </div>
  )
}

type EntryProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: LucideIcon; danger?: boolean }

function Entry({ icon: Icon, danger, children, className = '', ...button }: EntryProps) {
  return (
    <button
      type="button"
      role="menuitem"
      {...button}
      className={`flex w-full cursor-pointer items-center gap-3.5 px-4 py-2 text-left text-sm font-medium outline-none hover:bg-slate-100 focus-visible:bg-slate-100 dark:hover:bg-slate-700 dark:focus-visible:bg-slate-700 ${
        danger ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-100'
      } ${className}`}
    >
      {Icon && <Icon size={17} className={`shrink-0 ${danger ? '' : 'text-slate-500 dark:text-slate-300'}`} />}
      {children}
    </button>
  )
}

const Divider = () => <hr className="my-1.5 border-slate-200 dark:border-slate-700" />

/** `onClose(true)` hands the keyboard back to the button. */
function Menu({ item, anchor, onClose }: { item: RelicItem; anchor: DOMRect; onClose: (refocus?: boolean) => void }) {
  const { user } = useAuth()
  const { collections, reload } = useLibrary()
  const dialogs = useDialog()
  const navigate = useNavigate()
  const main = useRef<HTMLDivElement>(null)
  const flyout = useRef<HTMLDivElement>(null)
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

  // The menu is pinned to the screen, so it closes rather than drift from its card
  useEffect(() => {
    const inside = (target: EventTarget | null) =>
      target instanceof Node && (main.current?.contains(target) || flyout.current?.contains(target))
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose(true)
    const scroll = (e: Event) => !inside(e.target) && onClose()
    const resize = () => onClose()
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', resize)
    }
  }, [onClose])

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
      {/* Invisible: a press anywhere else only closes the menu */}
      <div aria-hidden="true" className="fixed inset-0 z-40" onClick={() => onClose()} />

      <Panel anchor={anchor} label={`Options for ${item.title}`} role={confirming ? 'dialog' : 'menu'} ref={main}>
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
            <Divider />
            <Entry icon={Trash2} danger onClick={() => setConfirming(true)} onPointerEnter={() => setFolderRow(null)}>
              Delete
            </Entry>
          </>
        )}
      </Panel>

      {!narrow && folderRow && !confirming && (
        <Panel anchor={folderRow} side label="Move to folder" ref={flyout}>
          {folderList}
        </Panel>
      )}
    </>
  )
}

/** The "⋮" on a card: edit, move to a folder or delete without opening the item. */
export default function ItemMenu({ item, className }: { item: RelicItem; className: string }) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const close = useCallback((refocus?: boolean) => {
    setAnchor(null)
    if (refocus) button.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Item options"
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        title="Item options"
        onClick={(e) => setAnchor(e.currentTarget.getBoundingClientRect())}
        className={className}
      >
        <MoreVertical size={16} />
      </button>
      {/* Outside the card, which would otherwise clip it */}
      {anchor && createPortal(<Menu item={item} anchor={anchor} onClose={close} />, document.body)}
    </>
  )
}

/** The menu that drops from a "⋮" button: beside it, with nothing dimmed. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical, type LucideIcon } from 'lucide-react'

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
export function Panel({ anchor, side, label, role = 'menu', children }: { anchor: DOMRect; side?: boolean; label: string; role?: string; children: ReactNode }) {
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
      ref={box}
      data-menu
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

export function Entry({ icon: Icon, danger, children, className = '', ...button }: EntryProps) {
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

export const Divider = () => <hr className="my-1.5 border-slate-200 dark:border-slate-700" />

/** Closes on a press elsewhere, on Escape, and when the page moves under it. */
function Dismiss({ onClose, children }: { onClose: (refocus?: boolean) => void; children: ReactNode }) {
  // The menu is pinned to the screen, so it closes rather than drift from its button
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose(true)
    // A long list inside the menu may scroll
    const scroll = (e: Event) => !(e.target instanceof Element && e.target.closest('[data-menu]')) && onClose()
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

  return (
    <>
      {/* Invisible: a press anywhere else only closes the menu */}
      <div aria-hidden="true" className="fixed inset-0 z-40" onClick={() => onClose()} />
      {children}
    </>
  )
}

/** A "⋮" button and what drops from it. `onClose(true)` hands the keyboard back to the button. */
export default function Dropdown({
  label,
  className,
  size = 16,
  children,
}: {
  label: string
  className: string
  size?: number
  children: (anchor: DOMRect, onClose: (refocus?: boolean) => void) => ReactNode
}) {
  /** The button pressed and where it was then; null while shut. */
  const [opened, setOpened] = useState<{ button: HTMLButtonElement; anchor: DOMRect } | null>(null)
  const close = useCallback(
    (refocus?: boolean) => {
      if (refocus) opened?.button.focus({ preventScroll: true })
      setOpened(null)
    },
    [opened],
  )

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!opened}
        title={label}
        onClick={(e) => setOpened({ button: e.currentTarget, anchor: e.currentTarget.getBoundingClientRect() })}
        className={className}
      >
        <MoreVertical size={size} />
      </button>
      {/* Outside whatever holds the button, which might otherwise clip it */}
      {opened && createPortal(<Dismiss onClose={close}>{children(opened.anchor, close)}</Dismiss>, document.body)}
    </>
  )
}

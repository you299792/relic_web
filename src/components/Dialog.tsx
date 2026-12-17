import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Info, Pencil, Trash2, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'

interface Action {
  value: string
  label: string
  tone?: 'primary' | 'danger' | 'plain'
}

interface Options {
  title: string
  message?: string
  blurBackdrop?: boolean
  /** Shows a text box, starting with `initial`. */
  input?: { label: string; initial: string }
  actions: Action[]
  /** Null hides the Cancel button. */
  cancelLabel?: string | null
}

/** What was chosen, and what was typed. Null when dismissed. */
type Answer = { value: string; text: string } | null

interface Request {
  id: number
  options: Options
  resolve: (answer: Answer) => void
}

interface Dialogs {
  choose: (options: Options) => Promise<Answer>
  confirm: (options: { title: string; message: string; confirmLabel: string; danger?: boolean; blurBackdrop?: boolean }) => Promise<boolean>
  /** The trimmed text, or null when dismissed or left empty. */
  prompt: (options: { title: string; message?: string; label: string; initial: string; confirmLabel: string }) => Promise<string | null>
  notify: (title: string, message: string) => Promise<void>
}

const DialogContext = createContext<Dialogs | null>(null)

export function useDialog() {
  const dialogs = useContext(DialogContext)
  if (!dialogs) throw new Error('useDialog needs a DialogProvider')
  return dialogs
}

const TONES = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  danger: 'bg-red-500 text-white hover:bg-red-600',
  plain: 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-red-500',
}

function Modal({ options, onAnswer }: { options: Options; onAnswer: (answer: Answer) => void }) {
  const { title, message, input, actions, cancelLabel = 'Cancel' } = options
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const safe = useRef<HTMLButtonElement>(null)
  const [text, setText] = useState(input?.initial ?? '')
  const danger = actions.some((a) => a.tone === 'danger')
  const empty = !!input && !text.trim()
  // Several choices are listed one under another
  const stacked = actions.length > 1

  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    if (field.current) field.current.select()
    // Where deleting is offered, Enter must not do it by accident
    else safe.current?.focus()
    return () => element.close()
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!empty) onAnswer({ value: actions[0].value, text: text.trim() })
  }

  const Icon = danger ? Trash2 : input ? Pencil : Info
  const button = 'cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold disabled:cursor-default disabled:opacity-40'

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onAnswer(null)
      }}
      // A press on the dimmed background
      onMouseDown={(e) => e.target === e.currentTarget && onAnswer(null)}
      className={`m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/60 ${options.blurBackdrop === false ? '' : 'backdrop:backdrop-blur-sm'}`}
    >
      <form onSubmit={submit} className="p-6">
        <div className="flex items-start justify-between">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${danger ? 'bg-red-500/15 text-red-500' : 'bg-indigo-500/15 text-indigo-500'}`}>
            <Icon size={20} />
          </span>
          <button type="button" aria-label="Close" onClick={() => onAnswer(null)} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X size={18} />
          </button>
        </div>
        <h2 id="dialog-title" className="mt-4 break-words text-lg font-extrabold text-slate-900 dark:text-slate-50">{title}</h2>
        {message && <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400">{message}</p>}
        {input && (
          <input
            ref={field}
            aria-label={input.label}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-4 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
          />
        )}
        <div className={`mt-6 flex gap-2 ${stacked ? 'flex-col' : 'justify-end'}`}>
          {cancelLabel && !stacked && (
            <button ref={safe} type="button" onClick={() => onAnswer(null)} className={`${button} text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800`}>
              {cancelLabel}
            </button>
          )}
          {actions.map(({ value, label, tone = 'primary' }, index) => (
            <button
              key={value}
              ref={!cancelLabel && index === 0 ? safe : undefined}
              type={index === 0 && !stacked ? 'submit' : 'button'}
              disabled={empty}
              onClick={index === 0 && !stacked ? undefined : () => onAnswer({ value, text: text.trim() })}
              className={`${button} ${TONES[tone]}`}
            >
              {label}
            </button>
          ))}
          {cancelLabel && stacked && (
            <button ref={safe} type="button" onClick={() => onAnswer(null)} className={`${button} text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800`}>
              {cancelLabel}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

/** The site's own questions and warnings, in place of the browser's pop-ups. */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null)
  const current = useRef<Request | null>(null)
  const count = useRef(0)
  const { key } = useLocation()

  const finish = useCallback((answer: Answer) => {
    const open = current.current
    current.current = null
    setRequest(null)
    open?.resolve(answer)
  }, [])

  // Leaving the page drops the question, so it can't act on something no longer in view
  useEffect(() => () => finish(null), [key, finish])

  const dialogs = useMemo<Dialogs>(() => {
    const choose = (options: Options) =>
      new Promise<Answer>((resolve) => {
        finish(null)
        current.current = { id: ++count.current, options, resolve }
        setRequest(current.current)
      })
    return {
      choose,
      confirm: async ({ title, message, confirmLabel, danger, blurBackdrop }) =>
        !!(await choose({ title, message, blurBackdrop, actions: [{ value: 'yes', label: confirmLabel, tone: danger ? 'danger' : 'primary' }] })),
      prompt: async ({ title, message, label, initial, confirmLabel }) =>
        (await choose({ title, message, input: { label, initial }, actions: [{ value: 'yes', label: confirmLabel }] }))?.text || null,
      notify: async (title, message) => {
        await choose({ title, message, actions: [{ value: 'ok', label: 'OK' }], cancelLabel: null })
      },
    }
  }, [finish])

  return (
    <DialogContext.Provider value={dialogs}>
      {children}
      {request && <Modal key={request.id} options={request.options} onAnswer={finish} />}
    </DialogContext.Provider>
  )
}

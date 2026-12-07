import { useState, type FormEvent, type TextareaHTMLAttributes } from 'react'
import { AuthField as Field, Notice } from './auth'
import { useLibrary } from '../data/library'
import { activeCollections } from '../utils/trash'
import { folderTree } from '../utils/folders'
import { formatBytes, isTooLarge, MAX_ATTACHMENTS, MAX_FILE_BYTES } from '../utils/attachments'

export interface ItemValues {
  category: 'link' | 'note' | 'file'
  title: string
  url: string
  note: string
  /** As typed: separated by commas or spaces. */
  tags: string
  /** Empty for no folder. */
  collectionId: string
  /** Picked files, only for a new file item. */
  files?: File[]
}

export const parseTags = (text: string) => text.split(/[,\s]+/).filter(Boolean)

function TextArea({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="mb-4 block">
      <span className="mb-2 block text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <textarea
        {...props}
        className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-600 placeholder:text-slate-400"
      />
    </label>
  )
}

interface ItemFormProps {
  initial: ItemValues
  /** Lets a new item switch between a link, a note and files. */
  chooseCategory?: boolean
  submitLabel: string
  /** Returns a warning to confirm before saving, or null. */
  warn?: (values: ItemValues) => string | null
  onSubmit: (values: ItemValues) => Promise<void>
  onCancel: () => void
}

export default function ItemForm({ initial, chooseCategory, submitLabel, warn, onSubmit, onCancel }: ItemFormProps) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const folders = folderTree(activeCollections(useLibrary().collections))

  const set = (field: Exclude<keyof ItemValues, 'files'>) => (value: string) => {
    setWarning(null)
    setValues((v) => ({ ...v, [field]: value }))
  }

  const pickFiles = (files: File[]) => {
    setWarning(null)
    setError(null)
    // The first file's name is a starting point for the title
    setValues((v) => ({ ...v, files, title: v.title || (files[0]?.name.replace(/\.[^.]+$/, '') ?? '') }))
  }

  const problem = (): string | null => {
    if (values.category === 'file' && chooseCategory) {
      const files = values.files ?? []
      if (files.length === 0) return 'Choose at least one file.'
      if (files.length > MAX_ATTACHMENTS) return `An item can hold up to ${MAX_ATTACHMENTS} files.`
      const big = files.find((f) => isTooLarge(f.size))
      if (big) return `“${big.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}, which is the most a file can be.`
    }
    if (values.category === 'link' && !values.url.trim()) return 'Enter the link’s address.'
    if (values.category === 'note' && !values.note.trim()) return 'Write something in the note.'
    if (!values.title.trim()) return 'Enter a title.'
    return null
  }

  const save = async (confirmed: boolean) => {
    if (busy) return
    const found = problem()
    setError(found)
    if (found) return
    const duplicate = confirmed ? null : (warn?.(values) ?? null)
    setWarning(duplicate)
    if (duplicate) return
    setBusy(true)
    try {
      await onSubmit(values)
    } catch (err) {
      console.error('Failed to save the item:', err)
      setError(err instanceof Error ? err.message : 'Couldn’t save. Try again.')
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void save(false)
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      {error && <Notice tone="error">{error}</Notice>}
      {warning && (
        <Notice tone="info">
          {warning}{' '}
          <button type="button" onClick={() => void save(true)} className="cursor-pointer font-bold underline">
            Save anyway
          </button>
        </Notice>
      )}

      {chooseCategory && (
        <div role="radiogroup" aria-label="Kind of item" className="mb-5 flex gap-2">
          {(['link', 'note', 'file'] as const).map((category) => (
            <button
              key={category}
              type="button"
              role="radio"
              aria-checked={values.category === category}
              onClick={() => set('category')(category)}
              className={`cursor-pointer rounded-xl px-5 py-2 text-sm font-bold capitalize ${
                values.category === category
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      {values.category === 'file' && chooseCategory && (
        <div className="mb-4">
          <input
            type="file"
            multiple
            aria-label="Files"
            onChange={(e) => pickFiles([...(e.target.files ?? [])])}
            className="w-full cursor-pointer rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-sm text-slate-500 file:mr-4 file:cursor-pointer file:rounded-xl file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:font-bold file:text-white"
          />
          <ul className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {values.files?.map((file, i) => (
              <li key={i} className="break-words">{file.name} · {formatBytes(file.size)}</li>
            ))}
          </ul>
        </div>
      )}
      {values.category === 'link' && (
        <Field label="Link" value={values.url} onChange={set('url')} placeholder="https://example.com/article" />
      )}
      <Field label="Title" value={values.title} onChange={set('title')} placeholder="Title" />
      <TextArea
        label={values.category === 'note' ? 'Note' : 'Notes (optional)'}
        rows={values.category === 'note' ? 10 : 4}
        value={values.note}
        onChange={(e) => set('note')(e.target.value)}
        placeholder={values.category === 'note' ? 'Write your note, idea or snippet here…' : 'Key takeaways or thoughts…'}
      />
      <Field label="Tags" value={values.tags} onChange={set('tags')} placeholder="e.g. design, reading, work" />

      <label className="mb-4 block">
        <span className="mb-2 block text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">
          Folder
        </span>
        <select
          value={values.collectionId}
          onChange={(e) => set('collectionId')(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 text-[15px] font-medium text-slate-800 dark:text-slate-100"
        >
          <option value="">No folder</option>
          {folders.map(({ folder, depth }) => (
            <option key={folder.id} value={folder.id}>
              {'\u00a0\u00a0\u00a0'.repeat(depth) + folder.name}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-2xl bg-indigo-600 px-6 py-3 font-bold text-white hover:bg-indigo-700 disabled:bg-indigo-300"
        >
          {busy ? 'Saving…' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="cursor-pointer px-4 text-sm font-bold text-slate-500">
          Cancel
        </button>
      </div>
    </form>
  )
}

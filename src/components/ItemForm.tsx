import { useEffect, useState, type DragEvent, type FormEvent, type ReactNode } from 'react'
import { FileText, Image as ImageIcon, ImagePlus, Link as LinkIcon, Paperclip, UploadCloud, X, type LucideIcon } from 'lucide-react'
import { Notice } from './auth'
import { ItemCard } from './ItemGrid'
import { useLibrary } from '../data/library'
import type { Attachment, RelicItem } from '../types/models'
import { activeCollections, isDeleted } from '../utils/trash'
import { folderTree } from '../utils/folders'
import { formatBytes, isTooLarge, MAX_ATTACHMENTS, MAX_FILE_BYTES } from '../utils/attachments'
import { popularTags } from '../utils/search'
import { deriveLinkMeta, toWebUrl } from '../utils/url'

export interface ItemValues {
  category: 'link' | 'note' | 'file'
  title: string
  url: string
  note: string
  /** As typed: separated by commas or spaces. */
  tags: string
  /** Empty for no folder. */
  collectionId: string
  /** Existing cloud attachments when editing a file item. */
  existingFiles?: Attachment[]
  /** Picked files, for a new file item or newly added files when editing. */
  files?: File[]
  /** Optional thumbnail image, only for a new item. */
  thumbnail?: File | null
}

export const parseTags = (text: string) => text.split(/[,\s]+/).filter(Boolean)

const KINDS: { key: ItemValues['category']; label: string; hint: string; icon: LucideIcon; tint: string; active: string }[] = [
  { key: 'link', label: 'Link', hint: 'A page to come back to', icon: LinkIcon, tint: 'bg-indigo-500/15 text-indigo-500', active: 'border-indigo-500 ring-indigo-500/25' },
  { key: 'note', label: 'Note', hint: 'An idea or a snippet', icon: FileText, tint: 'bg-amber-500/15 text-amber-500', active: 'border-amber-500 ring-amber-500/25' },
  { key: 'file', label: 'File', hint: 'Photos and documents', icon: Paperclip, tint: 'bg-emerald-500/15 text-emerald-500', active: 'border-emerald-500 ring-emerald-500/25' },
]

const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6'
const control =
  'w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-[15px] font-medium text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {children}
    </label>
  )
}

/** How a picked item will look on Home. */
function Preview({ values }: { values: ItemValues }) {
  const first = values.files?.[0]
  const picture =
    values.category === 'file' && first?.type.startsWith('image/')
      ? first
      : values.thumbnail ?? null
  const [image, setImage] = useState<string | null>(null)
  useEffect(() => {
    if (!picture) return
    const address = URL.createObjectURL(picture)
    setImage(address)
    return () => {
      URL.revokeObjectURL(address)
      setImage(null)
    }
  }, [picture])

  const url = values.category === 'link' ? toWebUrl(values.url) : null
  const item: RelicItem = {
    id: 'preview',
    category: values.category,
    type: values.category === 'note' ? 'note' : values.category === 'file' ? 'file' : 'website',
    title: values.title.trim() || 'Your title',
    note: values.note.trim(),
    source: values.category === 'note' ? 'Quick Note' : values.category === 'file' ? 'Local File' : url ? deriveLinkMeta(url).source : 'Web',
    tags: parseTags(values.tags),
    image,
    attachments:
      values.category === 'file'
        ? (values.files ?? []).map((f, i) => ({ id: String(i), uri: '', name: f.name, size: f.size, mimeType: f.type }))
        : [],
    savedAt: 'Just now',
    createdAt: '',
  }

  return (
    // Only a picture of the card: it can't be clicked or tabbed into
    <div inert aria-hidden="true">
      <p className="mb-2 text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">Preview</p>
      <ul className="[&>li]:mb-0">
        <ItemCard item={item} controls={false} />
      </ul>
    </div>
  )
}

function ThumbnailField({
  file,
  hint,
  onChange,
}: {
  file: File | null | undefined
  hint: string
  onChange: (file: File | null) => void
}) {
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return
    const address = URL.createObjectURL(file)
    setPreview(address)
    return () => {
      URL.revokeObjectURL(address)
      setPreview(null)
    }
  }, [file])

  const pick = (picked?: File | null) => {
    if (!picked) return
    onChange(picked)
  }

  const drop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const dropped = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'))
    if (dropped) pick(dropped)
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="block text-[11px] font-extrabold tracking-widest uppercase text-slate-500 dark:text-slate-400">
          Thumbnail (optional)
        </span>
        {file && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="cursor-pointer text-xs font-bold text-red-500 hover:text-red-600"
          >
            Remove
          </button>
        )}
      </div>

      {file && preview ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-950">
          <img src={preview} alt="" className="h-44 w-full object-cover" />
          <button
            type="button"
            aria-label="Remove thumbnail"
            onClick={() => onChange(null)}
            className="absolute top-2.5 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-red-600"
          >
            <X size={14} />
          </button>
          <label className="absolute right-2.5 bottom-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600">
            <ImageIcon size={13} /> Change
            <input
              type="file"
              accept="image/*"
              aria-label="Change thumbnail"
              onChange={(e) => {
                pick(e.target.files?.[0])
                e.target.value = ''
              }}
              className="sr-only"
            />
          </label>
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-5 py-6 text-center focus-within:border-indigo-500 ${
            dragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <ImagePlus size={18} />
          </span>
          <span className="pointer-events-none text-sm font-bold text-slate-700 dark:text-slate-200">
            Click or drop an image
          </span>
          <span className="pointer-events-none text-xs text-slate-400">{hint}</span>
          <input
            type="file"
            accept="image/*"
            aria-label="Thumbnail image"
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
            className="sr-only"
          />
        </label>
      )}
    </div>
  )
}

interface ItemFormProps {
  initial: ItemValues
  /** Lets a new item switch between a link, a note and files, and previews it. */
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
  const [dragging, setDragging] = useState(false)
  const [titleEdited, setTitleEdited] = useState(() => !!initial.title.trim())
  const { items, collections } = useLibrary()
  const folders = folderTree(activeCollections(collections))
  const tags = parseTags(values.tags)
  const suggestions = popularTags(items.filter((i) => !isDeleted(i)), 12)
    .filter((tag) => !tags.some((t) => t.toLowerCase() === tag.toLowerCase()))
    .slice(0, 8)
  const picking = values.category === 'file'
  const totalFiles = (values.existingFiles?.length ?? 0) + (values.files?.length ?? 0)
  const firstFile = values.files?.[0]
  const canPickThumbnail =
    !!chooseCategory &&
    (values.category === 'link' ||
      values.category === 'note' ||
      (values.category === 'file' && !!firstFile && !firstFile.type.startsWith('image/')))
  const site = values.category === 'link' ? toWebUrl(values.url) : null

  const set = (field: Exclude<keyof ItemValues, 'files' | 'existingFiles' | 'thumbnail'>) => (value: string) => {
    setWarning(null)
    setError(null)
    setValues((v) => {
      const next = { ...v, [field]: value }
      if (chooseCategory && !titleEdited) {
        if (field === 'url' && v.category === 'link' && value.includes('.')) {
          const clean = value.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0]
          if (clean.length > 2) next.title = clean.charAt(0).toUpperCase() + clean.slice(1)
        } else if (field === 'note' && v.category === 'note') {
          const firstLine = value.trim().split('\n')[0]?.slice(0, 40) ?? ''
          if (firstLine) next.title = firstLine
        }
      }
      return next
    })
  }

  const setThumbnail = (thumbnail: File | null) => {
    setWarning(null)
    setError(null)
    setValues((v) => ({ ...v, thumbnail }))
  }

  const addFiles = (added: File[]) => {
    if (added.length === 0) return
    setWarning(null)
    setError(null)
    // The first file's name is a starting point for the title
    setValues((v) => {
      const files = [...(v.files ?? []), ...added]
      return { ...v, files, title: v.title || files[0].name.replace(/\.[^.]+$/, '') }
    })
  }

  const removeExistingFile = (id: string) => {
    setWarning(null)
    setError(null)
    setValues((v) => ({ ...v, existingFiles: v.existingFiles?.filter((f) => f.id !== id) }))
  }

  const removeFile = (index: number) => {
    setWarning(null)
    setError(null)
    setValues((v) => ({ ...v, files: v.files?.filter((_, i) => i !== index) }))
  }

  const drop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    addFiles([...e.dataTransfer.files])
  }

  const problem = (): string | null => {
    if (picking) {
      const files = values.files ?? []
      if (totalFiles === 0) return 'Choose at least one file.'
      if (totalFiles > MAX_ATTACHMENTS) return `An item can hold up to ${MAX_ATTACHMENTS} files.`
      const big = files.find((f) => isTooLarge(f.size))
      if (big) return `“${big.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}, which is the most a file can be.`
    }
    if (values.thumbnail) {
      if (!values.thumbnail.type.startsWith('image/')) return 'Choose an image file for the thumbnail.'
      if (isTooLarge(values.thumbnail.size)) return `The thumbnail is larger than ${formatBytes(MAX_FILE_BYTES)}, which is the most a file can be.`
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
    <form onSubmit={submit} noValidate>
      {chooseCategory && (
        <div role="radiogroup" aria-label="Kind of item" className="mb-5 grid grid-cols-3 gap-3">
          {KINDS.map(({ key, label, hint, icon: Icon, tint, active }) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={values.category === key}
              onClick={() => set('category')(key)}
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border bg-white dark:bg-slate-900 p-4 text-center transition sm:flex-row sm:gap-3 sm:text-left ${
                values.category === key ? `ring-4 ${active}` : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                <Icon size={20} />
              </span>
              <span>
                <span className="block font-bold text-slate-900 dark:text-slate-100">{label}</span>
                <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className={`${panel} space-y-5`}>
          {picking && (
            <div>
              <label
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={drop}
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center focus-within:border-emerald-500 ${
                  dragging ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500'
                }`}
              >
                <UploadCloud size={32} className="pointer-events-none text-emerald-500" />
                <span className="pointer-events-none font-bold text-slate-800 dark:text-slate-100">Drop files here, or click to choose</span>
                <span className="pointer-events-none text-xs text-slate-400">
                  Up to {MAX_ATTACHMENTS} files, {formatBytes(MAX_FILE_BYTES)} each
                </span>
                <input
                  type="file"
                  multiple
                  aria-label="Files"
                  onChange={(e) => {
                    addFiles([...(e.target.files ?? [])])
                    // So a removed file can be picked again
                    e.target.value = ''
                  }}
                  className="sr-only"
                />
              </label>
              {(!!values.existingFiles?.length || !!values.files?.length) && (
                <ul className="mt-3 space-y-2">
                  {values.existingFiles?.map((file) => (
                    <li key={file.id} className="flex items-center gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm">
                      <Paperclip size={15} className="shrink-0 text-emerald-500" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-slate-700 dark:text-slate-200">{file.name}</span>
                      {!!file.size && <span className="shrink-0 text-xs text-slate-400">{formatBytes(file.size)}</span>}
                      <button type="button" aria-label={`Remove ${file.name}`} onClick={() => removeExistingFile(file.id)} className="shrink-0 cursor-pointer text-slate-400 hover:text-red-500">
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                  {values.files?.map((file, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm">
                      <Paperclip size={15} className="shrink-0 text-emerald-500" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-slate-700 dark:text-slate-200">{file.name}</span>
                      <span className={`shrink-0 text-xs ${isTooLarge(file.size) ? 'font-bold text-red-500' : 'text-slate-400'}`}>
                        {formatBytes(file.size)}
                      </span>
                      <button type="button" aria-label={`Remove ${file.name}`} onClick={() => removeFile(i)} className="shrink-0 cursor-pointer text-slate-400 hover:text-red-500">
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {values.category === 'link' && (
            <div>
              <Field label="Link">
                <input value={values.url} onChange={(e) => set('url')(e.target.value)} placeholder="https://example.com/article" inputMode="url" className={control} />
              </Field>
              {site && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-500">
                  <LinkIcon size={12} /> From {deriveLinkMeta(site).source}
                </p>
              )}
            </div>
          )}
          <Field label="Title">
            <input
              value={values.title}
              onChange={(e) => {
                setTitleEdited(true)
                set('title')(e.target.value)
              }}
              placeholder="Title"
              className={`${control} text-lg font-bold`}
            />
          </Field>
          <Field label={values.category === 'note' ? 'Note' : 'Notes (optional)'}>
            <textarea
              rows={values.category === 'note' ? 12 : 5}
              value={values.note}
              onChange={(e) => set('note')(e.target.value)}
              placeholder={values.category === 'note' ? 'Write your note, idea or snippet here…' : 'Key takeaways or thoughts…'}
              className={`${control} leading-relaxed`}
            />
          </Field>
          {canPickThumbnail && (
            <ThumbnailField
              file={values.thumbnail}
              onChange={setThumbnail}
              hint={
                values.category === 'link'
                  ? 'Add a preview image for this web link'
                  : values.category === 'note'
                    ? 'Attach an image thumbnail to this note'
                    : 'Add a cover image for this file'
              }
            />
          )}
        </div>

        <div className="space-y-5">
          <div className={`${panel} space-y-5`}>
            <Field label="Folder">
              <select value={values.collectionId} onChange={(e) => set('collectionId')(e.target.value)} className={`${control} cursor-pointer`}>
                <option value="">No folder</option>
                {folders.map(({ folder, depth }) => (
                  <option key={folder.id} value={folder.id}>
                    {'\u00a0\u00a0\u00a0'.repeat(depth) + folder.name}
                  </option>
                ))}
              </select>
            </Field>
            <div>
              <Field label="Tags">
                <input value={values.tags} onChange={(e) => set('tags')(e.target.value)} placeholder="e.g. design, reading, work" className={control} />
              </Field>
              {suggestions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {suggestions.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => set('tags')([...tags, tag].join(', '))}
                      className="cursor-pointer rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {chooseCategory && <Preview values={values} />}

          <div>
            {error && <Notice tone="error">{error}</Notice>}
            {warning && (
              <Notice tone="info">
                {warning}{' '}
                <button type="button" onClick={() => void save(true)} className="cursor-pointer font-bold underline">
                  Save anyway
                </button>
              </Notice>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full cursor-pointer rounded-2xl bg-indigo-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 disabled:bg-indigo-300"
            >
              {busy ? 'Saving…' : submitLabel}
            </button>
            <button type="button" onClick={onCancel} className="mt-1 w-full cursor-pointer py-2.5 text-sm font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}

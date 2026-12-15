import { useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, FileText, Folder, Link as LinkIcon, Paperclip, Pencil, Trash2, Eye, EyeOff, StickyNote } from 'lucide-react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import FileList from '../components/FileList'
import { CATEGORY_COLORS } from '../components/Graph'
import ItemForm, { parseTags, type ItemValues } from '../components/ItemForm'
import RelatedItems from '../components/RelatedItems'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import Dropdown, { Divider, Entry, Panel } from '../components/Dropdown'
import { useAuth } from '../context/AuthContext'
import { setHidden, trashItem, updateItem, updateItemFiles, type ItemChanges } from '../data/api'
import { useSignedUrl } from '../data/files'
import { useLibrary } from '../data/library'
import { checkDuplicateItem } from '../services/duplicate'
import type { RelicItem } from '../types/models'
import { getAttachments } from '../utils/attachments'
import { activeCollections, isDeleted } from '../utils/trash'
import { toWebUrl } from '../utils/url'

const TYPES = {
  link: { label: 'Link', icon: LinkIcon },
  note: { label: 'Note', icon: FileText },
  file: { label: 'File', icon: Paperclip },
}

const toValues = (item: RelicItem): ItemValues => ({
  category: item.category,
  title: item.title,
  url: item.url ?? '',
  note: item.note ?? '',
  tags: item.tags.join(', '),
  collectionId: item.collectionId ?? '',
  existingFiles: item.category === 'file' ? getAttachments(item) : undefined,
  files: [],
})

function Editor({ item, onDone }: { item: RelicItem; onDone: () => void }) {
  const { user } = useAuth()
  const { items, reload } = useLibrary()
  // What the item was when editing began: only fields changed since then are written
  const [before] = useState(() => toValues(item))

  const warn = (values: ItemValues) => {
    const titleChanged = values.title.trim() !== before.title.trim()
    const url = values.category === 'link' ? (toWebUrl(values.url) ?? values.url) : undefined
    const urlChanged = values.category === 'link' && url !== item.url
    const noteChanged = values.note.trim() !== before.note.trim()
    const addedFiles = values.category === 'file' ? (values.files ?? []) : []
    if (!titleChanged && !urlChanged && !noteChanged && addedFiles.length === 0) return null

    const others = items.filter((i) => !isDeleted(i) && i.id !== item.id)
    const base = {
      category: values.category,
      title: titleChanged ? values.title.trim() : '',
      url: urlChanged ? url : undefined,
      note: noteChanged ? values.note.trim() : undefined,
    }
    const candidates =
      addedFiles.length > 0
        ? addedFiles.map((f) => ({ ...base, fileName: f.name, fileSize: f.size }))
        : [base]
    for (const candidate of candidates) {
      const result = checkDuplicateItem(candidate, others)
      if (result.isDuplicate) return result.reason ?? 'This looks like something you already saved.'
    }
    return null
  }

  const save = async (values: ItemValues) => {
    if (!user) return
    const changes: ItemChanges = {}
    if (values.title !== before.title) changes.title = values.title
    if (values.note !== before.note) changes.note = values.note
    if (values.collectionId !== before.collectionId) changes.collectionId = values.collectionId || null
    if (values.tags !== before.tags) changes.tags = parseTags(values.tags)
    if (values.category === 'link' && values.url !== before.url) {
      const url = toWebUrl(values.url)
      if (!url) throw new Error('Enter a valid link, like https://example.com.')
      changes.url = url
    }
    await updateItem(user.id, item.id, changes)
    const filesChanged =
      values.category === 'file' &&
      ((values.files?.length ?? 0) > 0 || (values.existingFiles?.length ?? 0) !== (before.existingFiles?.length ?? 0))
    if (filesChanged) {
      await updateItemFiles(user.id, item, values.existingFiles ?? [], values.files ?? [])
    }
    await reload()
    onDone()
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Page title="Edit item" subtitle={item.title}>
        <ItemForm initial={before} submitLabel="Save changes" warn={warn} onSubmit={save} onCancel={onDone} />
      </Page>
    </div>
  )
}

export default function Item() {
  const { id } = useParams()
  const { items, collections, canHide, loading, error, reload } = useLibrary()
  const navigate = useNavigate()
  // The menu on a card can ask for the editor straight away
  const location = useLocation()
  const [editing, setEditing] = useState(!!location.state?.edit)
  const dialog = useDialog()
  const [failed, setFailed] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const item = items.find((i) => i.id === id && !isDeleted(i))
  const thumbnail = useSignedUrl(item?.thumbnailPath)

  // Returns to wherever this item was opened from; a page opened directly has only Home to go to
  const cameFromSomewhere = location.key !== 'default'
  const back = (
    <Link
      to="/"
      onClick={(e) => {
        if (!cameFromSomewhere) return
        e.preventDefault()
        navigate(-1)
      }}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-indigo-500"
    >
      <ArrowLeft size={16} /> {cameFromSomewhere ? 'Back' : 'Home'}
    </Link>
  )

  if (loading) return <p className="text-sm text-slate-400">Loading…</p>
  if (!item) {
    return (
      <>
        {back}
        <p className="text-sm text-slate-400">{error ?? 'This item isn’t here. It may have been deleted.'}</p>
      </>
    )
  }
  if (editing) return <Editor item={item} onDone={() => setEditing(false)} />

  const href = item.url ? toWebUrl(item.url) : null
  const folder = activeCollections(collections).find((c) => c.id === item.collectionId)
  const files = item.category === 'file' ? getAttachments(item) : []

  const remove = async () => {
    const sure = await dialog.confirm({ title: 'Delete this item?', message: `“${item.title}” moves to Recently Deleted, where it’s kept for 30 days.`, confirmLabel: 'Delete', danger: true })
    if (!sure) return
    setFailed(null)
    try {
      await trashItem(item.id)
      await reload()
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Failed to delete the item:', err)
      setFailed('Couldn’t delete. Try again.')
    }
  }

  const toggleHidden = async () => {
    setFailed(null)
    try {
      await setHidden(item.id, !item.hiddenAt)
      await reload()
    } catch (err) {
      console.error('Failed to hide or unhide the item:', err)
      setFailed(item.hiddenAt ? 'Couldn’t unhide. Try again.' : 'Couldn’t hide. Try again.')
    }
  }

  const type = TYPES[item.category] ?? TYPES.note
  const TypeIcon = type.icon
  const color = CATEGORY_COLORS[item.category]
  const picture = item.image || thumbnail
  const saved = new Date(item.createdAt)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href!)
      setCopied(item.id)
    } catch (err) {
      console.warn('Could not copy the link:', err)
      setFailed('Couldn’t copy the link.')
    }
  }

  const action =
    'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-4 py-2.5 text-sm font-bold'
  const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5'

  return (
    <article className="mx-auto max-w-6xl">
      {back}
      {item.hiddenAt && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-slate-200/70 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
          <EyeOff size={16} /> Hidden from Home and folders.
          <button type="button" onClick={() => void toggleHidden()} className="ml-auto cursor-pointer font-bold text-indigo-600 dark:text-indigo-400">
            Unhide
          </button>
        </p>
      )}
      <header className={`${panel} mb-4 sm:p-7`} style={{ backgroundImage: `linear-gradient(135deg, ${color}33, ${color}08 70%)` }}>
        <div className="flex items-start gap-3">
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-2 self-center text-xs font-bold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-white" style={{ background: color }}>
            <TypeIcon size={13} /> {type.label}
          </span>
          <span className="break-all">{item.source}</span>
          <span>· {item.savedAt}</span>
        </p>
          <Dropdown
            label="Item options"
            size={20}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-200 hover:border-indigo-500 aria-expanded:border-indigo-500"
          >
            {(anchor, close) => {
              const pick = (run: () => unknown) => () => {
                close()
                void run()
              }
              return (
                <Panel anchor={anchor} label={`Options for ${item.title}`}>
                  <Entry icon={Pencil} onClick={pick(() => setEditing(true))}>
                    Edit
                  </Entry>
                  {canHide && (
                    <Entry icon={item.hiddenAt ? Eye : EyeOff} onClick={pick(toggleHidden)}>
                      {item.hiddenAt ? 'Unhide' : 'Hide'}
                    </Entry>
                  )}
                  <Divider />
                  <Entry icon={Trash2} danger onClick={pick(remove)}>
                    Delete
                  </Entry>
                </Panel>
              )
            }}
          </Dropdown>
        </div>
        <h1 className="mt-4 break-words text-3xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
          {item.title}
        </h1>
        {item.url && <p className="mt-2 truncate text-sm font-medium text-slate-500 dark:text-slate-400">{item.url}</p>}

        {href && (
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              <ExternalLink size={15} /> Open link
            </a>
            <button type="button" onClick={() => void copy()} className={`${action} text-slate-700 dark:text-slate-200 hover:border-indigo-500`}>
              {copied === item.id ? <Check size={15} /> : <Copy size={15} />} {copied === item.id ? 'Copied' : 'Copy link'}
            </button>
          </div>
        )}
        {failed && <p role="alert" className="mt-3 text-sm text-red-500">{failed}</p>}
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-4">
          {picture && <img src={picture} alt="" referrerPolicy="no-referrer" className="max-h-96 w-full rounded-3xl object-cover" />}
          {/* A link without a picture gets a cover of its own, which opens it */}
          {!picture && href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group flex h-60 flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 p-6 text-center hover:border-indigo-500"
              style={{ backgroundImage: `linear-gradient(135deg, ${color}2e, ${color}0a)` }}
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white dark:bg-slate-900 text-3xl font-extrabold uppercase shadow-lg transition group-hover:scale-105" style={{ color }}>
                {new URL(href).hostname.replace(/^www\./, '').charAt(0)}
              </span>
              <span className="max-w-full truncate text-sm font-bold text-slate-600 dark:text-slate-300">{new URL(href).hostname.replace(/^www\./, '')}</span>
            </a>
          )}
          {item.note && (
            <div
              className={`rounded-3xl border p-6 ${
                item.category === 'note'
                  ? 'lg:min-h-[29rem] border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              {item.category !== 'note' && <h2 className="mb-2 font-bold text-slate-900 dark:text-slate-50">Notes</h2>}
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-700 dark:text-slate-300">{item.note}</p>
            </div>
          )}
          {files.length > 0 && <FileList files={files} />}
          {!item.note && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center hover:border-indigo-500"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                <StickyNote size={20} />
              </span>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Add a note</span>
              <span className="text-xs text-slate-400">Why you saved it, or what to remember</span>
            </button>
          )}
        </div>

        <aside className="space-y-4">
          <section className={panel}>
            <h2 className="mb-3 font-bold text-slate-900 dark:text-slate-50">Details</h2>
            <dl className="space-y-3 text-sm">
              {[
                ['Saved', Number.isNaN(saved.getTime()) ? item.savedAt : saved.toLocaleDateString(undefined, { dateStyle: 'long' })],
                ['Source', item.source],
                files.length > 0 ? ['Files', String(files.length)] : [],
              ].map(
                ([label, value]) =>
                  value && (
                    <div key={label} className="flex justify-between gap-4">
                      <dt className="text-slate-400">{label}</dt>
                      <dd className="min-w-0 break-words text-right font-semibold text-slate-700 dark:text-slate-200">{value}</dd>
                    </div>
                  )
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Folder</dt>
                <dd className="min-w-0 text-right font-semibold">
                  {folder ? (
                    <Link to={`/collections/${folder.id}`} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-indigo-500">
                      <Folder size={14} color={folder.color} fill={folder.color} className="shrink-0" />
                      <span className="break-words">{folder.name}</span>
                    </Link>
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
          <section className={panel}>
            <h2 className="mb-3 font-bold text-slate-900 dark:text-slate-50">Tags</h2>
            {item.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/tags?tag=${encodeURIComponent(tag)}`}
                    className="break-all rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No tags. Use Edit to add some.</p>
            )}
          </section>
          <RelatedItems key={item.id} item={item} />
        </aside>
      </div>
    </article>
  )
}

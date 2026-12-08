import { useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, FileText, Folder, Link as LinkIcon, Paperclip, Pencil, Trash2, EyeOff } from 'lucide-react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import FileList from '../components/FileList'
import { CATEGORY_COLORS } from '../components/Graph'
import ItemForm, { parseTags, type ItemValues } from '../components/ItemForm'
import RelatedItems from '../components/RelatedItems'
import Page from '../components/Page'
import { useDialog } from '../components/Dialog'
import { useAuth } from '../context/AuthContext'
import { setHidden, trashItem, updateItem, type ItemChanges } from '../data/api'
import { useSignedUrl } from '../data/files'
import { useLibrary } from '../data/library'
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
})

function Editor({ item, onDone }: { item: RelicItem; onDone: () => void }) {
  const { user } = useAuth()
  const { reload } = useLibrary()
  // What the item was when editing began: only fields changed since then are written
  const [before] = useState(() => toValues(item))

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
    await reload()
    onDone()
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Page title="Edit item" subtitle={item.title}>
        <ItemForm initial={before} submitLabel="Save changes" onSubmit={save} onCancel={onDone} />
      </Page>
    </div>
  )
}

export default function Item() {
  const { id } = useParams()
  const { items, collections, loading, error, reload } = useLibrary()
  const navigate = useNavigate()
  // The menu on a card can ask for the editor straight away
  const [editing, setEditing] = useState(!!useLocation().state?.edit)
  const dialog = useDialog()
  const [failed, setFailed] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const item = items.find((i) => i.id === id && !isDeleted(i))
  const thumbnail = useSignedUrl(item?.thumbnailPath)

  const back = (
    <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-indigo-500">
      <ArrowLeft size={16} /> Home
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

  const unhide = async () => {
    setFailed(null)
    try {
      await setHidden(item.id, false)
      await reload()
    } catch (err) {
      console.error('Failed to unhide the item:', err)
      setFailed('Couldn’t unhide. Try again.')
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
          <button type="button" onClick={() => void unhide()} className="ml-auto cursor-pointer font-bold text-indigo-600 dark:text-indigo-400">
            Unhide
          </button>
        </p>
      )}
      <header className={`${panel} mb-4 sm:p-7`} style={{ backgroundImage: `linear-gradient(135deg, ${color}33, ${color}08 70%)` }}>
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-white" style={{ background: color }}>
            <TypeIcon size={13} /> {type.label}
          </span>
          <span className="break-all">{item.source}</span>
          <span>· {item.savedAt}</span>
        </p>
        <h1 className="mt-4 break-words text-3xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
          {item.title}
        </h1>
        {item.url && <p className="mt-2 truncate text-sm font-medium text-slate-500 dark:text-slate-400">{item.url}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          {href && (
            <>
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
                <ExternalLink size={15} /> Open link
              </a>
              <button type="button" onClick={() => void copy()} className={`${action} text-slate-700 dark:text-slate-200 hover:border-indigo-500`}>
                {copied === item.id ? <Check size={15} /> : <Copy size={15} />} {copied === item.id ? 'Copied' : 'Copy link'}
              </button>
            </>
          )}
          <button type="button" onClick={() => setEditing(true)} className={`${action} text-slate-700 dark:text-slate-200 hover:border-indigo-500`}>
            <Pencil size={15} /> Edit
          </button>
          <button type="button" onClick={() => void remove()} className={`${action} text-red-500 hover:border-red-500`}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
        {failed && <p role="alert" className="mt-3 text-sm text-red-500">{failed}</p>}
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          {picture && <img src={picture} alt="" referrerPolicy="no-referrer" className="max-h-96 w-full rounded-3xl object-cover" />}
          {item.note && (
            <div
              className={`rounded-3xl border p-6 ${
                item.category === 'note'
                  ? 'border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              {item.category !== 'note' && <h2 className="mb-2 font-bold text-slate-900 dark:text-slate-50">Notes</h2>}
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-700 dark:text-slate-300">{item.note}</p>
            </div>
          )}
          {files.length > 0 && <FileList files={files} />}
          <RelatedItems key={item.id} item={item} />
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
        </aside>
      </div>
    </article>
  )
}

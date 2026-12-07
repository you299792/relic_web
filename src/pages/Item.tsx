import { useState } from 'react'
import { ArrowLeft, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ItemForm, { parseTags, type ItemValues } from '../components/ItemForm'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { trashItem, updateItem, type ItemChanges } from '../data/api'
import { useLibrary } from '../data/library'
import type { RelicItem } from '../types/models'
import { getAttachments } from '../utils/attachments'
import { activeCollections, isDeleted } from '../utils/trash'
import { toWebUrl } from '../utils/url'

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
    <Page title="Edit item" subtitle={item.title}>
      <ItemForm initial={before} submitLabel="Save changes" onSubmit={save} onCancel={onDone} />
    </Page>
  )
}

export default function Item() {
  const { id } = useParams()
  const { items, collections, loading, error, reload } = useLibrary()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const item = items.find((i) => i.id === id && !isDeleted(i))

  const back = (
    <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-slate-500">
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
    if (!window.confirm(`Move “${item.title}” to Recently Deleted?`)) return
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

  return (
    <article>
      {back}
      {item.image && (
        <img src={item.image} alt="" referrerPolicy="no-referrer" className="mb-6 max-h-80 w-full rounded-2xl object-cover" />
      )}
      <p className="text-xs font-semibold text-slate-400">
        {item.source ?? item.category} · {item.savedAt}
        {folder && (
          <>
            {' · '}
            <Link to={`/collections/${folder.id}`} className="text-indigo-500">{folder.name}</Link>
          </>
        )}
      </p>
      <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
        {item.title}
      </h1>

      <div className="mt-5 flex flex-wrap gap-3">
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
          >
            <ExternalLink size={15} /> Open link
          </a>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-bold text-slate-700 dark:text-slate-200"
        >
          <Pencil size={15} /> Edit
        </button>
        <button
          type="button"
          onClick={() => void remove()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-red-500"
        >
          <Trash2 size={15} /> Delete
        </button>
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-red-500">{failed}</p>}

      {item.note && (
        <p className="mt-8 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-700 dark:text-slate-300">
          {item.note}
        </p>
      )}
      {files.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-2 text-[11px] font-extrabold tracking-widest uppercase text-slate-500">Files</h2>
          <ul className="text-sm text-slate-600 dark:text-slate-300">
            {files.map((file) => (
              <li key={file.id} className="break-words">{file.name}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-400">Opening files on the web is coming soon.</p>
        </div>
      )}
      {item.tags.length > 0 && (
        <p className="mt-8 break-words text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          {item.tags.map((tag) => `#${tag}`).join('  ')}
        </p>
      )}
    </article>
  )
}

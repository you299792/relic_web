import { useNavigate, useSearchParams } from 'react-router-dom'
import ItemForm, { parseTags, type ItemValues } from '../components/ItemForm'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { createFileItem, createItem } from '../data/api'
import { useLibrary } from '../data/library'
import { checkDuplicateItem } from '../services/duplicate'
import { isDeleted } from '../utils/trash'
import { toWebUrl } from '../utils/url'

export default function NewItem() {
  const { user } = useAuth()
  const { items, reload } = useLibrary()
  const navigate = useNavigate()
  const folder = useSearchParams()[0].get('folder') ?? ''

  const warn = (values: ItemValues) => {
    const url = values.category === 'link' ? (toWebUrl(values.url) ?? values.url) : undefined
    // Something in Recently Deleted doesn't count as a duplicate
    const live = items.filter((item) => !isDeleted(item))
    const candidate = { category: values.category, title: values.title, url, note: values.note }
    // Each file is checked, not just the first
    const candidates =
      values.category === 'file' && values.files
        ? values.files.map((f) => ({ ...candidate, fileName: f.name, fileSize: f.size }))
        : [candidate]
    for (const next of candidates) {
      const result = checkDuplicateItem(next, live)
      if (result.isDuplicate) return result.reason ?? 'This looks like something you already saved.'
    }
    return null
  }

  const save = async (values: ItemValues) => {
    if (!user) return
    const shared = {
      title: values.title.trim(),
      note: values.note.trim() || undefined,
      tags: parseTags(values.tags),
      collectionId: values.collectionId || null,
    }
    if (values.category === 'file') {
      const fileId = await createFileItem(user.id, { ...shared, files: values.files ?? [], thumbnail: values.thumbnail ?? null })
      await reload()
      navigate(`/items/${fileId}`, { replace: true })
      return
    }
    const url = values.category === 'link' ? toWebUrl(values.url) : null
    if (values.category === 'link' && !url) throw new Error('Enter a valid link, like https://example.com.')
    const id = await createItem(user.id, {
      ...shared,
      category: values.category,
      url: url ?? undefined,
      thumbnail: values.thumbnail ?? null,
    })
    await reload()
    navigate(`/items/${id}`, { replace: true })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Page title="New item" subtitle="Save a link, write a note or upload files.">
        <ItemForm
          initial={{ category: 'link', title: '', url: '', note: '', tags: '', collectionId: folder }}
          chooseCategory
          submitLabel="Save"
          warn={warn}
          onSubmit={save}
          onCancel={() => navigate(folder ? `/collections/${folder}` : '/')}
        />
      </Page>
    </div>
  )
}

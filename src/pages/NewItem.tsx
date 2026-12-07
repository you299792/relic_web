import { useNavigate, useSearchParams } from 'react-router-dom'
import ItemForm, { parseTags, type ItemValues } from '../components/ItemForm'
import Page from '../components/Page'
import { useAuth } from '../context/AuthContext'
import { createItem } from '../data/api'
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
    const result = checkDuplicateItem({ category: values.category, title: values.title, url, note: values.note }, live)
    return result.isDuplicate ? (result.reason ?? 'This looks like something you already saved.') : null
  }

  const save = async (values: ItemValues) => {
    if (!user || values.category === 'file') return
    const url = values.category === 'link' ? toWebUrl(values.url) : null
    if (values.category === 'link' && !url) throw new Error('Enter a valid link, like https://example.com.')
    const id = await createItem(user.id, {
      category: values.category,
      title: values.title.trim(),
      url: url ?? undefined,
      note: values.note.trim() || undefined,
      tags: parseTags(values.tags),
      collectionId: values.collectionId || null,
    })
    await reload()
    navigate(`/items/${id}`, { replace: true })
  }

  return (
    <Page title="New item" subtitle="Save a link or write a note.">
      <ItemForm
        initial={{ category: 'link', title: '', url: '', note: '', tags: '', collectionId: folder }}
        chooseCategory
        submitLabel="Save"
        warn={warn}
        onSubmit={save}
        onCancel={() => navigate(folder ? `/collections/${folder}` : '/')}
      />
    </Page>
  )
}

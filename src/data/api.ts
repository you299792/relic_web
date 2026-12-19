/**
 * Reads and writes the account's data directly. The phone app syncs with the same tables,
 * so rows are built with the same helpers it uses (services/sync-rows).
 */
import type { SavedPositions } from '../hooks/useGraphPositions'
import { supabase } from '../lib/supabase'
import { filePath, removeFiles, thumbnailPath, uploadFile } from './files'
import {
  collectionToRow,
  itemToRow,
  makeCollectionRow,
  makeItemRow,
  makeLinkRow,
  makePositionRow,
  rowToCollection,
  rowToItem,
  rowToLink,
  type ItemRow,
} from '../services/sync-rows'
import type { Attachment, Collection, ItemCategory, ItemLink, RelicItem } from '../types/models'
import { fileFields, fileItemType, getAttachments, toAttachments } from '../utils/attachments'
import { formatSavedAt } from '../utils/date'
import { folderTreeIds } from '../utils/trash'
import { deriveLinkMeta } from '../utils/url'
import { uuid } from '../utils/uuid'

const PAGE = 1000

export interface Library {
  /** Every item and folder, including those in Recently Deleted. */
  items: RelicItem[]
  collections: Collection[]
  links: ItemLink[]
  /** Where items were placed in the graph. */
  positions: SavedPositions
  /** False until the database has the column that records hidden items. */
  canHide: boolean
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

/** The database returns at most a page of rows at a time. */
async function fetchAll(table: string, columns: string, order: string[]) {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select(columns)
    for (const column of order) query = query.order(column)
    const { data, error } = await query.range(from, from + PAGE - 1)
    check(error)
    const page = (data ?? []) as unknown as Record<string, unknown>[]
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

/** When each hidden item was hidden, or null if the database can't record that yet. */
async function fetchHidden(): Promise<Map<string, string> | null> {
  const hidden = new Map<string, string>()
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('items').select('id,hidden_at').not('hidden_at', 'is', null).order('id').range(from, from + PAGE - 1)
    // "No such column": supabase/add-item-hidden.sql hasn't been run
    if (error?.code === '42703') return null
    check(error)
    for (const row of data ?? []) hidden.set(String(row.id), String(row.hidden_at))
    if ((data?.length ?? 0) < PAGE) return hidden
  }
}

const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)

export async function fetchLibrary(): Promise<Library> {
  const [items, collections, tags, itemTags, links, positions, hidden] = await Promise.all([
    fetchAll(
      'items',
      'id,category,type,title,source,url,note,image_url,file_path,thumbnail_path,file_name,file_size,mime_type,attachments,collection_id,created_at,deleted_at,deleted_with',
      ['id']
    ),
    fetchAll('collections', 'id,name,color,parent_id,created_at,deleted_at,deleted_with', ['id']),
    fetchAll('tags', 'id,name', ['id']),
    fetchAll('item_tags', 'item_id,tag_id', ['item_id', 'tag_id']),
    fetchAll('item_links', 'id,from_id,to_id,created_at', ['id']),
    fetchAll('graph_positions', 'item_id,x,y', ['item_id']),
    fetchHidden(),
  ])

  const tagName = new Map(tags.map((t) => [String(t.id), String(t.name)]))
  const tagsByItem = new Map<string, string[]>()
  for (const row of itemTags) {
    const name = tagName.get(String(row.tag_id))
    if (!name) continue
    const key = String(row.item_id)
    tagsByItem.set(key, [...(tagsByItem.get(key) ?? []), name])
  }

  return {
    items: items
      .map((r) => {
        const item = rowToItem(makeItemRow(r, tagsByItem.get(String(r.id)) ?? []))
        return { ...item, savedAt: formatSavedAt(item.createdAt), hiddenAt: hidden?.get(item.id) ?? null }
      })
      .sort(newestFirst),
    collections: collections.map((r) => rowToCollection(makeCollectionRow(r))).sort(newestFirst),
    links: links.map((r) => rowToLink(makeLinkRow(r))),
    positions: Object.fromEntries(positions.map(makePositionRow).map((p) => [p.item_id, { x: p.x, y: p.y }])),
    canHide: !!hidden,
  }
}

/** Makes an item's tags exactly `tags`, creating any that don't exist yet. */
async function saveTags(userId: string, itemId: string, tags: string[]) {
  let wanted: { id: string }[] = []
  if (tags.length > 0) {
    check(
      (
        await supabase.from('tags').upsert(
          tags.map((name) => ({ user_id: userId, name })),
          { onConflict: 'user_id,name', ignoreDuplicates: true }
        )
      ).error
    )
    const { data, error } = await supabase.from('tags').select('id').in('name', tags)
    check(error)
    wanted = data ?? []
  }
  check((await supabase.from('item_tags').delete().eq('item_id', itemId)).error)
  if (wanted.length > 0) {
    const rows = wanted.map((tag) => ({ user_id: userId, item_id: itemId, tag_id: tag.id }))
    check((await supabase.from('item_tags').insert(rows)).error)
  }
}

export interface NewItem {
  category: Exclude<ItemCategory, 'file'>
  title: string
  url?: string
  note?: string
  tags?: string[]
  collectionId?: string | null
  /** The site's name and picture, when saving an article from Discover. */
  source?: string
  image?: string | null
  /** Optional picked thumbnail image, uploaded to cloud storage. */
  thumbnail?: File | null
}

/** The row for a new link or note. Files are added with their upload. */
function newItemRow(input: NewItem, id = uuid(), thumbPath: string | null = null): ItemRow {
  const meta = input.category === 'link' && input.url ? deriveLinkMeta(input.url) : null
  return itemToRow({
    id,
    category: input.category,
    type: meta?.type ?? input.category,
    title: input.title,
    // The same defaults the app gives a new item
    source: input.source ?? meta?.source ?? (input.category === 'note' ? 'Quick Note' : 'Web'),
    image: input.image,
    thumbnailPath: thumbPath,
    url: input.url,
    note: input.note,
    tags: input.tags?.length ? input.tags : [input.category],
    collectionId: input.collectionId,
    createdAt: new Date().toISOString(),
    savedAt: '',
  })
}

export async function createItem(userId: string, input: NewItem): Promise<string> {
  const id = uuid()
  let thumbPath: string | null = null
  if (input.thumbnail) {
    thumbPath = thumbnailPath(userId, id, input.thumbnail)
    await uploadFile(thumbPath, input.thumbnail)
  }
  try {
    const { tags, ...row } = newItemRow(input, id, thumbPath)
    check((await supabase.from('items').insert({ ...row, user_id: userId })).error)
    await saveTags(userId, row.id, tags)
    return row.id
  } catch (err) {
    if (thumbPath) await removeFiles([thumbPath])
    throw err
  }
}

export interface ItemChanges {
  title?: string
  url?: string
  note?: string
  tags?: string[]
  collectionId?: string | null
}

/** Writes only what changed, so an edit made on the phone to something else isn't undone. */
export async function updateItem(userId: string, id: string, changes: ItemChanges) {
  const columns: Record<string, unknown> = {}
  if (changes.title !== undefined) columns.title = changes.title.trim() || 'Untitled'
  if (changes.url !== undefined) Object.assign(columns, { url: changes.url, ...deriveLinkMeta(changes.url) })
  if (changes.note !== undefined) columns.note = changes.note
  if (changes.collectionId !== undefined) columns.collection_id = changes.collectionId
  if (Object.keys(columns).length > 0) check((await supabase.from('items').update(columns).eq('id', id)).error)
  if (changes.tags !== undefined) {
    // Cleaned the way the app cleans them: lowercase, without "#", no repeats
    await saveTags(userId, id, makeItemRow({ id }, changes.tags).tags)
  }
}

/** Uploads newly added files, updates the item's attachment columns, and removes deleted files from storage. */
export async function updateItemFiles(userId: string, item: RelicItem, kept: Attachment[], added: File[]) {
  const newAttachments = toAttachments(
    added.map((file) => ({ uri: '', name: file.name, size: file.size, mimeType: file.type || null })),
  ).map((a) => ({ ...a, path: filePath(userId, item.id, a.id, a.name) }))

  const uploaded: string[] = []
  try {
    for (const [index, file] of added.entries()) {
      await uploadFile(newAttachments[index].path, file)
      uploaded.push(newAttachments[index].path)
    }
    const next = [...kept, ...newAttachments]
    const first = next[0]
    const fields = fileFields(next)
    const columns = {
      type: fileItemType(first, !!(item.image || item.thumbnailPath)),
      file_path: first?.path ?? null,
      file_name: fields.fileName,
      file_size: fields.fileSize,
      mime_type: fields.mimeType,
      attachments: next.map((a) => ({
        id: a.id,
        name: a.name,
        size: a.size ?? null,
        mime_type: a.mimeType ?? null,
        path: a.path ?? null,
      })),
    }
    check((await supabase.from('items').update(columns).eq('id', item.id)).error)

    const keptPaths = new Set(next.map((a) => a.path).filter((p): p is string => !!p))
    const removedPaths = getAttachments(item)
      .map((a) => a.path)
      .filter((p): p is string => !!p && !keptPaths.has(p))
    if (item.filePath && !keptPaths.has(item.filePath) && !removedPaths.includes(item.filePath)) {
      removedPaths.push(item.filePath)
    }
    await removeFiles([...new Set(removedPaths)])
  } catch (err) {
    await removeFiles(uploaded)
    throw err
  }
}

/** Puts several items in a folder at once, or removes them from their folders. */
export async function moveItems(ids: string[], collectionId: string | null) {
  if (ids.length === 0) return
  check((await supabase.from('items').update({ collection_id: collectionId }).in('id', ids)).error)
}

export async function setHiddenItems(ids: string[], hidden: boolean) {
  if (ids.length === 0) return
  check((await supabase.from('items').update({ hidden_at: hidden ? new Date().toISOString() : null }).in('id', ids)).error)
}

export async function setHidden(id: string, hidden: boolean) {
  await setHiddenItems([id], hidden)
}

/** Moves an item to Recently Deleted. */
export async function trashItems(ids: string[]) {
  if (ids.length === 0) return
  check((await supabase.from('items').update({ deleted_at: new Date().toISOString() }).in('id', ids)).error)
}

export async function trashItem(id: string) {
  await trashItems([id])
}

export async function createFolder(userId: string, name: string, color: string, parentId: string | null = null) {
  const row = collectionToRow({ id: uuid(), name, color, parentId, createdAt: new Date().toISOString() })
  check((await supabase.from('collections').insert({ ...row, user_id: userId })).error)
  return row.id
}

export async function updateFolder(id: string, changes: { name?: string; color?: string }) {
  check((await supabase.from('collections').update(changes).eq('id', id)).error)
}

/**
 * Moves a folder and its subfolders to Recently Deleted. With `withItems`, the items in them
 * go too; otherwise they stay and remember their folder. The same rules as the app.
 */
export async function trashFolder(all: Collection[], rootId: string, withItems: boolean) {
  const ids = folderTreeIds(all, rootId)
  if (ids.length === 0) return
  // The same time for both, so they expire and are restored together
  const gone = { deleted_at: new Date().toISOString(), deleted_with: rootId }
  // Folders first: if interrupted, no item is deleted without its folder
  check((await supabase.from('collections').update(gone).in('id', ids)).error)
  if (withItems) {
    check((await supabase.from('items').update(gone).in('collection_id', ids).is('deleted_at', null)).error)
  }
}

async function tagId(name: string): Promise<string | null> {
  const { data, error } = await supabase.from('tags').select('id').eq('name', name)
  check(error)
  return data?.[0]?.id ?? null
}

/** Removes a tag from every item. The items themselves are kept. */
export async function deleteTag(name: string) {
  check((await supabase.from('tags').delete().eq('name', name)).error)
}

/** Renames a tag on every item. If the new name is already a tag, the two are merged. */
export async function renameTag(userId: string, from: string, to: string) {
  const [fromId, toId] = await Promise.all([tagId(from), tagId(to)])
  if (!fromId || from === to) return
  if (!toId) {
    check((await supabase.from('tags').update({ name: to }).eq('id', fromId)).error)
    return
  }
  const tagged = await fetchAll('item_tags', 'item_id,tag_id', ['item_id', 'tag_id'])
  const rows = tagged
    .filter((row) => row.tag_id === fromId)
    .map((row) => ({ user_id: userId, item_id: row.item_id, tag_id: toId }))
  if (rows.length > 0) {
    // An item that had both tags already has this row
    const options = { onConflict: 'item_id,tag_id', ignoreDuplicates: true }
    check((await supabase.from('item_tags').upsert(rows, options)).error)
  }
  // Deleting the old tag also removes its remaining links to items
  await deleteTag(from)
}

export interface NewFileItem {
  title: string
  note?: string
  tags?: string[]
  collectionId?: string | null
  files: File[]
  thumbnail?: File | null
}

/** Uploads the files first, so an item never points at a file that isn't there. */
export async function createFileItem(userId: string, input: NewFileItem): Promise<string> {
  const id = uuid()
  const attachments = toAttachments(
    input.files.map((file) => ({ uri: '', name: file.name, size: file.size, mimeType: file.type || null }))
  ).map((a) => ({ ...a, path: filePath(userId, id, a.id, a.name) }))
  const uploaded: string[] = []
  try {
    for (const [index, file] of input.files.entries()) {
      await uploadFile(attachments[index].path, file)
      uploaded.push(attachments[index].path)
    }
    let thumbPath: string | null = null
    if (input.thumbnail && !attachments[0]?.mimeType?.startsWith('image/')) {
      thumbPath = thumbnailPath(userId, id, input.thumbnail)
      await uploadFile(thumbPath, input.thumbnail)
      uploaded.push(thumbPath)
    }
    const { tags, ...row } = itemToRow({
      ...fileFields(attachments),
      id,
      category: 'file',
      type: fileItemType(attachments[0], !!thumbPath),
      title: input.title,
      source: 'Local File',
      note: input.note,
      filePath: attachments[0].path,
      thumbnailPath: thumbPath,
      tags: input.tags?.length ? input.tags : ['file'],
      collectionId: input.collectionId,
      createdAt: new Date().toISOString(),
      savedAt: '',
    })
    check((await supabase.from('items').insert({ ...row, user_id: userId })).error)
    await saveTags(userId, id, tags).catch((err) => console.warn('The item was saved without its tags:', err))
    return id
  } catch (err) {
    await removeFiles(uploaded)
    throw err
  }
}

/** Relates two items. The database keeps one connection per pair. */
export async function addLink(userId: string, fromId: string, toId: string) {
  const row = { id: uuid(), user_id: userId, from_id: fromId, to_id: toId, created_at: new Date().toISOString() }
  const { error } = await supabase.from('item_links').insert(row)
  // Already related, perhaps from the phone
  if (error && error.code !== '23505') throw new Error(error.message)
}

export async function removeLinks(linkIds: string[]) {
  if (linkIds.length > 0) check((await supabase.from('item_links').delete().in('id', linkIds)).error)
}

export async function savePositions(userId: string, positions: SavedPositions) {
  const rows = Object.entries(positions).map(([item_id, { x, y }]) => ({ user_id: userId, item_id, x, y }))
  if (rows.length === 0) return
  check((await supabase.from('graph_positions').upsert(rows, { onConflict: 'user_id,item_id' })).error)
}

/** Forgets the whole arrangement, so the graph is arranged automatically again. */
export async function resetPositions(userId: string) {
  check((await supabase.from('graph_positions').delete().eq('user_id', userId)).error)
}

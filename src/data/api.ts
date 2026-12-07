/**
 * Reads and writes the account's data directly. The phone app syncs with the same tables,
 * so rows are built with the same helpers it uses (services/sync-rows).
 */
import { supabase } from '../lib/supabase'
import {
  collectionToRow,
  itemToRow,
  makeCollectionRow,
  makeItemRow,
  makeLinkRow,
  rowToCollection,
  rowToItem,
  rowToLink,
  type ItemRow,
} from '../services/sync-rows'
import type { Collection, ItemCategory, ItemLink, RelicItem } from '../types/models'
import { formatSavedAt } from '../utils/date'
import { deriveLinkMeta } from '../utils/url'
import { uuid } from '../utils/uuid'

const PAGE = 1000

export interface Library {
  /** Every item and folder, including those in Recently Deleted. */
  items: RelicItem[]
  collections: Collection[]
  links: ItemLink[]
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

const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)

export async function fetchLibrary(): Promise<Library> {
  const [items, collections, tags, itemTags, links] = await Promise.all([
    fetchAll(
      'items',
      'id,category,type,title,source,url,note,image_url,file_path,thumbnail_path,file_name,file_size,mime_type,attachments,collection_id,created_at,deleted_at,deleted_with',
      ['id']
    ),
    fetchAll('collections', 'id,name,color,parent_id,created_at,deleted_at,deleted_with', ['id']),
    fetchAll('tags', 'id,name', ['id']),
    fetchAll('item_tags', 'item_id,tag_id', ['item_id', 'tag_id']),
    fetchAll('item_links', 'id,from_id,to_id,created_at', ['id']),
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
        return { ...item, savedAt: formatSavedAt(item.createdAt) }
      })
      .sort(newestFirst),
    collections: collections.map((r) => rowToCollection(makeCollectionRow(r))).sort(newestFirst),
    links: links.map((r) => rowToLink(makeLinkRow(r))),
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
}

/** The row for a new link or note. Files are added with their upload. */
function newItemRow(input: NewItem): ItemRow {
  const meta = input.category === 'link' && input.url ? deriveLinkMeta(input.url) : null
  return itemToRow({
    id: uuid(),
    category: input.category,
    type: meta?.type ?? input.category,
    title: input.title,
    // The same defaults the app gives a new item
    source: meta?.source ?? (input.category === 'note' ? 'Quick Note' : 'Web'),
    url: input.url,
    note: input.note,
    tags: input.tags?.length ? input.tags : [input.category],
    collectionId: input.collectionId,
    createdAt: new Date().toISOString(),
    savedAt: '',
  })
}

export async function createItem(userId: string, input: NewItem): Promise<string> {
  const { tags, ...row } = newItemRow(input)
  check((await supabase.from('items').insert({ ...row, user_id: userId })).error)
  await saveTags(userId, row.id, tags)
  return row.id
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

/** Moves an item to Recently Deleted. */
export async function trashItem(id: string) {
  check((await supabase.from('items').update({ deleted_at: new Date().toISOString() }).eq('id', id)).error)
}

export async function createFolder(userId: string, name: string, color: string, parentId: string | null = null) {
  const row = collectionToRow({ id: uuid(), name, color, parentId, createdAt: new Date().toISOString() })
  check((await supabase.from('collections').insert({ ...row, user_id: userId })).error)
  return row.id
}

export async function updateFolder(id: string, changes: { name?: string; color?: string }) {
  check((await supabase.from('collections').update(changes).eq('id', id)).error)
}

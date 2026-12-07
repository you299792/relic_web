/**
 * Restoring and permanently deleting, with the same rules as the app. Every permanent delete
 * asks the database to remove only what is still in Recently Deleted, so something restored
 * on the phone in the meantime is never touched.
 */
import { supabase } from '../lib/supabase'
import type { Collection, RelicItem } from '../types/models'
import { isDeleted, isExpired, RETENTION_DAYS, trashedFolderRoots } from '../utils/trash'
import { removeFiles } from './files'

const CHUNK = 100
const RESTORED = { deleted_at: null, deleted_with: null }

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

export async function restoreItem(id: string) {
  check((await supabase.from('items').update(RESTORED).eq('id', id)).error)
}

/** Restores a deleted folder, its subfolders, and any items deleted along with it. */
export async function restoreFolder(rootId: string) {
  check((await supabase.from('collections').update(RESTORED).eq('deleted_with', rootId)).error)
  check((await supabase.from('items').update(RESTORED).eq('deleted_with', rootId)).error)
}

interface StoredPaths {
  file_path: string | null
  thumbnail_path: string | null
  attachments: { path?: string | null }[] | null
}

/** Removes deleted items for good, with their stored files. Tags and relations go with them. */
export async function deleteItemsForever(ids: string[], deletedBefore?: string) {
  for (let i = 0; i < ids.length; i += CHUNK) {
    let query = supabase.from('items').delete().in('id', ids.slice(i, i + CHUNK)).not('deleted_at', 'is', null)
    if (deletedBefore) query = query.lt('deleted_at', deletedBefore)
    // The database says which rows it removed, so only their files are deleted
    const { data, error } = await query.select('file_path,thumbnail_path,attachments')
    check(error)
    const paths = ((data ?? []) as StoredPaths[])
      .flatMap((row) => [row.file_path, row.thumbnail_path, ...(row.attachments ?? []).map((a) => a.path)])
      .filter((path): path is string => !!path)
    await removeFiles([...new Set(paths)])
  }
}

/** Removes a deleted folder for good, with the subfolders and items deleted along with it. */
export async function deleteFolderForever(rootId: string, items: RelicItem[]) {
  await deleteItemsForever(items.filter((i) => i.deletedWith === rootId).map((i) => i.id))
  check((await supabase.from('collections').delete().eq('deleted_with', rootId).not('deleted_at', 'is', null)).error)
}

export async function emptyTrash(items: RelicItem[], collections: Collection[]) {
  await deleteItemsForever(items.filter(isDeleted).map((i) => i.id))
  for (const folder of trashedFolderRoots(collections)) await deleteFolderForever(folder.id, items)
}

/** Permanently deletes whatever has been in Recently Deleted for the full 30 days. */
export async function purgeExpired(items: RelicItem[], collections: Collection[]): Promise<boolean> {
  const now = Date.now()
  const cutoff = new Date(now - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const oldItems = items.filter((i) => isExpired(i, now)).map((i) => i.id)
  const oldFolders = trashedFolderRoots(collections).filter((c) => isExpired(c, now))
  if (oldItems.length === 0 && oldFolders.length === 0) return false
  await deleteItemsForever(oldItems, cutoff)
  for (const folder of oldFolders) {
    const result = await supabase.from('collections').delete().eq('deleted_with', folder.id).lt('deleted_at', cutoff)
    check(result.error)
  }
  return true
}

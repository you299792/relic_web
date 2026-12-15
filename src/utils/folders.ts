import type { Collection, RelicItem } from '../types/models'
import { isShown } from './hidden'

/** The same choices as the app. */
export const FOLDER_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4', '#EF4444']

const byName = (a: Collection, b: Collection) => a.name.localeCompare(b.name)

export const FOLDER_SORT_OPTIONS = [
  { key: 'name-asc', label: 'Name (A to Z)' },
  { key: 'name-desc', label: 'Name (Z to A)' },
  { key: 'items-desc', label: 'Most items' },
  { key: 'items-asc', label: 'Fewest items' },
  { key: 'created-desc', label: 'Newest folders' },
  { key: 'created-asc', label: 'Oldest folders' },
] as const

export type FolderSortKey = (typeof FOLDER_SORT_OPTIONS)[number]['key']

/** Sort folders by their name, visible direct-item count, or creation date. */
export function sortFolders(folders: Collection[], items: RelicItem[], sort: FolderSortKey): Collection[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.collectionId && isShown(item)) {
      counts.set(item.collectionId, (counts.get(item.collectionId) ?? 0) + 1)
    }
  }
  const createdTime = (folder: Collection) => {
    const time = new Date(folder.createdAt).getTime()
    return Number.isNaN(time) ? 0 : time
  }
  const compare = (a: Collection, b: Collection) => {
    switch (sort) {
      case 'name-desc':
        return byName(b, a)
      case 'items-desc':
        return (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || byName(a, b)
      case 'items-asc':
        return (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) || byName(a, b)
      case 'created-desc':
        return createdTime(b) - createdTime(a) || byName(a, b)
      case 'created-asc':
        return createdTime(a) - createdTime(b) || byName(a, b)
      default:
        return byName(a, b)
    }
  }
  return [...folders].sort(compare)
}

/** Every folder with how deeply it is nested, each followed by its subfolders. */
export function folderTree(folders: Collection[], parentId: string | null = null, depth = 0): { folder: Collection; depth: number }[] {
  if (depth > 20) return []
  return folders
    .filter((f) => (f.parentId ?? null) === parentId)
    .sort(byName)
    .flatMap((folder) => [{ folder, depth }, ...folderTree(folders, folder.id, depth + 1)])
}

/** A folder and the folders it sits in, outermost first. */
export function folderPath(folders: Collection[], id: string): Collection[] {
  const path: Collection[] = []
  let current = folders.find((f) => f.id === id)
  while (current && !path.includes(current)) {
    path.unshift(current)
    const parent: string | null | undefined = current.parentId
    current = folders.find((f) => f.id === parent)
  }
  return path
}

import type { Collection } from '../types/models'

/** The same choices as the app. */
export const FOLDER_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4', '#EF4444']

const byName = (a: Collection, b: Collection) => a.name.localeCompare(b.name)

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

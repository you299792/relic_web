import type { RelicItem } from '../types/models'

/** The same orders, under the same names, as the phone app's Home. */
export const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest to oldest' },
  { key: 'oldest', label: 'Oldest to newest' },
  { key: 'title-asc', label: 'Title (A to Z)' },
  { key: 'title-desc', label: 'Title (Z to A)' },
  { key: 'size-desc', label: 'Size (largest first)' },
  { key: 'size-asc', label: 'Size (smallest first)' },
  { key: 'type', label: 'Type' },
  { key: 'source', label: 'Source' },
] as const

export type SortKey = (typeof SORT_OPTIONS)[number]['key']

const createdTime = (item: RelicItem) => {
  const time = item.createdAt ? new Date(item.createdAt).getTime() : 0
  return Number.isNaN(time) ? 0 : time
}

const byTitle = (a: RelicItem, b: RelicItem) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })

const COMPARE: Record<SortKey, (a: RelicItem, b: RelicItem) => number> = {
  newest: (a, b) => createdTime(b) - createdTime(a),
  oldest: (a, b) => createdTime(a) - createdTime(b),
  'title-asc': byTitle,
  'title-desc': (a, b) => byTitle(b, a),
  'size-desc': (a, b) => (b.fileSize ?? 0) - (a.fileSize ?? 0) || byTitle(a, b),
  'size-asc': (a, b) => (a.fileSize ?? 0) - (b.fileSize ?? 0) || byTitle(a, b),
  type: (a, b) => a.type.localeCompare(b.type) || byTitle(a, b),
  source: (a, b) => (a.source ?? '').localeCompare(b.source ?? '', undefined, { sensitivity: 'base' }) || byTitle(a, b),
}

export const sortItems = (items: RelicItem[], key: SortKey) => [...items].sort(COMPARE[key])

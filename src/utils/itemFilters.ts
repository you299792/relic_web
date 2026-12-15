import type { RelicItem } from '../types/models'
import { getAttachments } from './attachments'

export type ItemFilterKey = 'link' | 'note' | 'file' | 'image' | 'video' | null

export const ITEM_FILTERS: { key: ItemFilterKey; label: string }[] = [
  { key: null, label: 'All' },
  { key: 'link', label: 'Links' },
  { key: 'note', label: 'Notes' },
  { key: 'file', label: 'Files' },
  { key: 'image', label: 'Images' },
  { key: 'video', label: 'Videos' },
]

const hasAttachmentType = (item: RelicItem, kind: string) =>
  getAttachments(item).some((file) => file.mimeType?.startsWith(kind))

const isVideo = (item: RelicItem) =>
  item.type === 'video' || (item.category === 'file' && hasAttachmentType(item, 'video/'))

export function matchesItemFilter(item: RelicItem, filter: ItemFilterKey): boolean {
  switch (filter) {
    case 'link':
    case 'note':
    case 'file':
      return item.category === filter
    case 'image':
      return !isVideo(item) && (
        item.type === 'image' ||
        !!item.image ||
        (item.category === 'file' && hasAttachmentType(item, 'image/'))
      )
    case 'video':
      return isVideo(item)
    default:
      return true
  }
}

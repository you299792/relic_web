import type { RelicItem } from '../types/models'
import { isDeleted } from './trash'

/** Set aside by the person: off Home and out of folders, but not deleted. */
export const isHidden = (item: RelicItem) => !!item.hiddenAt

/** What Home and the folder pages list. */
export const isShown = (item: RelicItem) => !isDeleted(item) && !isHidden(item)

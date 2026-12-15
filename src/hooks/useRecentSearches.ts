import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const MAX_RECENT = 6
const storageKey = (userId: string) => `relic:recent-searches:${userId}`

function readLocal(userId: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

function writeLocal(userId: string, list: string[]) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(list))
  } catch {
    // Ignore storage errors
  }
}

function mergeRecent(current: string[], query: string): string[] {
  const trimmed = query.trim()
  if (!trimmed) return current
  return [trimmed, ...current.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_RECENT)
}

async function syncAdd(userId: string, query: string) {
  const escaped = query.replace(/[\\%_]/g, '\\$&')
  await supabase.from('recent_searches').delete().eq('user_id', userId).ilike('query', escaped)
  await supabase.from('recent_searches').insert({ user_id: userId, query })
}

/** Records a search term for `userId` (used by both the TopBar and Search page). */
export function recordRecentSearch(userId: string | undefined, query: string) {
  const trimmed = query.trim()
  if (!userId || !trimmed) return
  const next = mergeRecent(readLocal(userId), trimmed)
  writeLocal(userId, next)
  void syncAdd(userId, trimmed).catch(() => {})
}

/** The user's latest 6 searches, newest first, synced with Supabase `recent_searches`. */
export function useRecentSearches(userId: string | undefined) {
  const [recent, setRecent] = useState<string[]>(() => (userId ? readLocal(userId) : []))

  useEffect(() => {
    if (!userId) return
    let active = true
    setRecent(readLocal(userId))
    void supabase
      .from('recent_searches')
      .select('query')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false })
      .limit(MAX_RECENT)
      .then(({ data, error }) => {
        if (!active || error || !data) return
        const list = data.map((row) => String(row.query)).filter(Boolean)
        writeLocal(userId, list)
        setRecent(list)
      })
    return () => {
      active = false
    }
  }, [userId])

  const addRecent = useCallback(
    (query: string) => {
      const trimmed = query.trim()
      if (!userId || !trimmed) return
      setRecent((current) => {
        const next = mergeRecent(current, trimmed)
        writeLocal(userId, next)
        return next
      })
      void syncAdd(userId, trimmed).catch(() => {})
    },
    [userId],
  )

  const clearRecent = useCallback(() => {
    if (!userId) return
    setRecent([])
    writeLocal(userId, [])
    void supabase.from('recent_searches').delete().eq('user_id', userId).then(() => {})
  }, [userId])

  return { recent: userId ? recent : [], addRecent, clearRecent }
}

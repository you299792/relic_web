import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { fetchLibrary, type Library } from './api'
import { purgeExpired } from './trash'

interface LibraryValue extends Library {
  loading: boolean
  error: string | null
  /** Reads everything again. Call after a change. */
  reload: () => Promise<void>
}

const LibraryContext = createContext<LibraryValue | null>(null)

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Library & { loading: boolean; error: string | null }>({
    items: [],
    collections: [],
    links: [],
    positions: {},
    canHide: false,
    loading: true,
    error: null,
  })
  // Only the newest read is used, so a slow older one can't put old data back
  const latest = useRef(0)
  const purged = useRef(false)

  const reload = useCallback(async () => {
    const run = ++latest.current
    try {
      let library = await fetchLibrary()
      // Once a visit, as the app does: clears what has been deleted for 30 days
      if (!purged.current) {
        purged.current = true
        const changed = await purgeExpired(library.items, library.collections).catch((err) => {
          // Nothing is lost if this fails; it runs again next time
          console.warn('Failed to clear expired items:', err)
          return false
        })
        if (changed) library = await fetchLibrary()
      }
      if (run === latest.current) setState({ ...library, loading: false, error: null })
    } catch (err) {
      console.error('Failed to load the library:', err)
      if (run === latest.current) {
        setState((s) => ({ ...s, loading: false, error: 'Couldn’t load your items. Check your connection.' }))
      }
    }
  }, [])

  useEffect(() => {
    void reload()
    // Picks up changes made on the phone when someone comes back to this tab
    const onFocus = () => void reload()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [reload])

  return <LibraryContext.Provider value={{ ...state, reload }}>{children}</LibraryContext.Provider>
}

export function useLibrary(): LibraryValue {
  const context = useContext(LibraryContext)
  if (!context) throw new Error('useLibrary must be used inside <LibraryProvider>')
  return context
}

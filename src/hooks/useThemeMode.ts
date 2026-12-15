import { useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'relic:theme'
const listeners = new Set<(mode: ThemeMode) => void>()

function readMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  } catch {
    // Ignore storage errors
  }
  return 'system'
}

function applyTheme(mode: ThemeMode) {
  const dark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

let currentMode: ThemeMode = typeof window !== 'undefined' ? readMode() : 'system'

if (typeof window !== 'undefined') {
  applyTheme(currentMode)
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (currentMode === 'system') applyTheme('system')
  })
}

export function setThemeMode(mode: ThemeMode) {
  currentMode = mode
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // Ignore storage errors
  }
  applyTheme(mode)
  listeners.forEach((listener) => listener(mode))
}

/** Current theme preference (`light`, `dark`, or `system`), synced across components. */
export function useThemeMode() {
  const [mode, setMode] = useState<ThemeMode>(currentMode)

  useEffect(() => {
    listeners.add(setMode)
    return () => {
      listeners.delete(setMode)
    }
  }, [])

  return [mode, setThemeMode] as const
}

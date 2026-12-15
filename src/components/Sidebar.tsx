import { useState } from 'react'
import {
  ChevronDown, CircleHelp, EyeOff, Folder, House, Info, LogOut, Menu, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Search, Shield, Sun, Tag, Trash2, Waypoints, X, type LucideIcon,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLibrary } from '../data/library'
import { useThemeMode, type ThemeMode } from '../hooks/useThemeMode'
import { supabase } from '../lib/supabase'
import { displayName } from '../utils/auth'
import { buildGraph } from '../utils/graph'
import { activeCollections, isDeleted, trashedFolderRoots } from '../utils/trash'

/** The most folders listed in the sidebar; the Collections page has them all. */
const SIDEBAR_FOLDERS = 6

/** A yes or no remembered in this browser. */
function useRemembered(key: string, initial: boolean) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved === null ? initial : saved === '1'
    } catch {
      return initial
    }
  })
  const toggle = () => {
    setValue(!value)
    try {
      localStorage.setItem(key, value ? '0' : '1')
    } catch {
      // Not remembered, which is harmless
    }
  }
  return [value, toggle] as const
}

const itemClass = (collapsed: boolean) => (state: { isActive: boolean }) =>
  `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${collapsed ? 'md:justify-center md:px-0' : ''} ${
    state.isActive
      ? 'bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
  }`

function Item({ to, label, icon: Icon, count, collapsed }: { to: string; label: string; icon: LucideIcon; count?: number; collapsed: boolean }) {
  return (
    <NavLink to={to} end={to === '/' || to === '/collections'} title={collapsed ? label : undefined} className={itemClass(collapsed)}>
      <Icon size={18} className="shrink-0" />
      <span className={`min-w-0 flex-1 truncate ${collapsed ? 'md:sr-only' : ''}`}>{label}</span>
      {!!count && <span className={`shrink-0 text-xs font-bold opacity-60 ${collapsed ? 'md:hidden' : ''}`}>{count}</span>}
    </NavLink>
  )
}

function Heading({ children, collapsed }: { children: string; collapsed: boolean }) {
  return (
    <>
      <p className={`px-3 pt-5 pb-1.5 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 dark:text-slate-500 ${collapsed ? 'md:hidden' : ''}`}>
        {children}
      </p>
      {/* Collapsed, a line stands in for the heading */}
      {collapsed && <hr className="mx-3 my-3 hidden border-slate-200 dark:border-slate-800 md:block" />}
    </>
  )
}

const THEMES: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

function ThemeSwitch({ collapsed }: { collapsed: boolean }) {
  const [mode, setMode] = useThemeMode()
  const current = THEMES.find((t) => t.value === mode) ?? THEMES[2]
  const next = THEMES[(THEMES.findIndex((t) => t.value === mode) + 1) % THEMES.length]
  const CurrentIcon = current.icon

  return (
    <div className="pt-2">
      {collapsed && (
        <button
          type="button"
          onClick={() => setMode(next.value)}
          title={`Theme: ${current.label} (switch to ${next.label})`}
          aria-label={`Theme: ${current.label}. Switch to ${next.label}`}
          className="mx-auto hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-500 md:flex"
        >
          <CurrentIcon size={17} />
        </button>
      )}
      <div
        role="group"
        aria-label="Theme"
        className={`grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 ${collapsed ? 'md:hidden' : ''}`}
      >
        {THEMES.map(({ value, label, icon: Icon }) => {
          const active = mode === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={active}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Collapsible to icons on wide screens, and a fold-down menu on narrow ones. */
export default function Sidebar() {
  const { user } = useAuth()
  const { items, collections, links } = useLibrary()
  const [collapsed, toggleCollapsed] = useRemembered('relic:sidebar-collapsed', false)
  const [showFolders, toggleFolders] = useRemembered('relic:sidebar-folders', true)
  const [menu, setMenu] = useState(false)

  const live = items.filter((i) => !isDeleted(i))
  const active = activeCollections(collections)
  const folders = active.filter((f) => !f.parentId).sort((a, b) => a.name.localeCompare(b.name))
  const trashedRoots = trashedFolderRoots(collections)
  const rootIds = new Set(trashedRoots.map((f) => f.id))
  const trashed = trashedRoots.length + items.filter((i) => isDeleted(i) && !(i.deletedWith && rootIds.has(i.deletedWith))).length
  const name = displayName(user)

  const icon = 'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-500'

  return (
    <aside
      className={`sticky top-0 z-20 flex shrink-0 flex-col border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 md:h-screen md:border-r md:border-b-0 md:transition-[width] md:duration-200 ${
        collapsed ? 'md:w-[4.75rem]' : 'md:w-64'
      }`}
    >
      <div className={`flex items-center gap-2 px-4 py-3 md:pt-5 ${collapsed ? 'md:flex-col md:px-0' : ''}`}>
        <Link to="/" onClick={() => setMenu(false)} className="flex min-w-0 flex-1 items-center gap-2.5 md:flex-none">
          <img src="/relic-logo.png" alt="" className="h-8 w-8 shrink-0 object-contain" />
          <span className={`text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 ${collapsed ? 'md:sr-only' : ''}`}>Relic</span>
        </Link>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`${icon} max-md:hidden ${collapsed ? '' : 'ml-auto'}`}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" className={`${icon} md:hidden`}>
          {menu ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div
        // Choosing somewhere to go closes the menu on narrow screens
        onClick={(e) => (e.target as Element).closest('a') && setMenu(false)}
        className={`min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-3 max-md:max-h-[calc(100dvh-4rem)] md:flex ${menu ? 'flex' : 'hidden'}`}
      >
        <nav aria-label="Main" className="flex flex-col gap-1">
          <Item to="/" label="Home" icon={House} count={live.filter((i) => !i.hiddenAt).length} collapsed={collapsed} />
          <Item to="/search" label="Search" icon={Search} collapsed={collapsed} />

          <Heading collapsed={collapsed}>Organize</Heading>
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <Item to="/collections" label="Collections" icon={Folder} count={active.length} collapsed={collapsed} />
            </div>
            {folders.length > 0 && (
              <button
                type="button"
                onClick={toggleFolders}
                aria-expanded={showFolders}
                aria-label={showFolders ? 'Hide folders' : 'Show folders'}
                className={`${icon} ${collapsed ? 'md:hidden' : ''}`}
              >
                <ChevronDown size={16} className={`transition-transform ${showFolders ? '' : '-rotate-90'}`} />
              </button>
            )}
          </div>
          {showFolders && folders.length > 0 && (
            <ul className={`ml-5 border-l border-slate-200 dark:border-slate-800 pl-2 ${collapsed ? 'md:hidden' : ''}`}>
              {folders.slice(0, SIDEBAR_FOLDERS).map((folder) => (
                <li key={folder.id}>
                  <NavLink
                    to={`/collections/${folder.id}`}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950 font-bold text-indigo-700 dark:text-indigo-300'
                          : 'font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: folder.color }} />
                    <span className="truncate">{folder.name}</span>
                  </NavLink>
                </li>
              ))}
              {folders.length > SIDEBAR_FOLDERS && (
                <li>
                  <Link to="/collections" className="block px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-indigo-500">
                    {folders.length - SIDEBAR_FOLDERS} more
                  </Link>
                </li>
              )}
            </ul>
          )}
          <Item to="/relations" label="Relations" icon={Waypoints} count={buildGraph(live, links).edges.length} collapsed={collapsed} />
          <Item to="/tags" label="Tags" icon={Tag} count={new Set(live.flatMap((i) => i.tags)).size} collapsed={collapsed} />
        </nav>

        <div className="mt-auto flex flex-col gap-1 pt-4">
          <Item to="/hidden" label="Hidden" icon={EyeOff} count={live.filter((i) => i.hiddenAt).length} collapsed={collapsed} />
          <Item to="/trash" label="Recently Deleted" icon={Trash2} count={trashed} collapsed={collapsed} />
          <Item to="/help" label="Help & Support" icon={CircleHelp} collapsed={collapsed} />
          <Item to="/about" label="About" icon={Info} collapsed={collapsed} />
          <Item to="/privacy" label="Privacy Policy" icon={Shield} collapsed={collapsed} />
          <ThemeSwitch collapsed={collapsed} />
          <div className={`mt-2 flex items-center gap-1 border-t border-slate-200 dark:border-slate-800 pt-3 ${collapsed ? 'md:flex-col' : ''}`}>
            <NavLink
              to="/account"
              title={collapsed ? 'Account' : undefined}
              className={({ isActive }) =>
                `flex min-w-0 items-center gap-3 rounded-xl p-2 ${collapsed ? 'flex-1 md:flex-none' : 'flex-1'} ${
                  isActive ? 'bg-indigo-50 dark:bg-indigo-950' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold uppercase text-white">
                {name.charAt(0)}
              </span>
              <span className={`min-w-0 ${collapsed ? 'md:sr-only' : ''}`}>
                <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{name || 'Account'}</span>
                <span className="block truncate text-xs text-slate-400">{user?.email !== name ? user?.email : 'Account settings'}</span>
              </span>
            </NavLink>
            <button
              type="button"
              // Signs out this browser only, so the phone app stays signed in
              onClick={() => void supabase.auth.signOut({ scope: 'local' })}
              aria-label="Sign out"
              title="Sign out"
              className={`${icon} hover:text-red-500`}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}

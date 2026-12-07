/**
 * Who has signed in on this browser, for the "Sign in as" tiles. Only a name and an email are
 * kept, never a password or anything that would sign someone in.
 */
import type { User } from '@supabase/supabase-js'
import { displayName, hasPassword } from '../utils/auth'

export interface RememberedAccount {
  email: string
  name: string
  /** Signs in with Google rather than a password. */
  google: boolean
  lastActive: string
}

const KEY = 'relic:accounts'
const MOST = 3

export function rememberedAccounts(): RememberedAccount[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((a) => typeof a?.email === 'string').slice(0, MOST) : []
  } catch {
    return []
  }
}

function save(accounts: RememberedAccount[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(accounts))
  } catch {
    // Not remembered, which is harmless
  }
}

export function forgetAccount(email: string) {
  save(rememberedAccounts().filter((a) => a.email !== email))
}

export function rememberAccount(user: User) {
  if (!user.email) return
  const account = { email: user.email, name: displayName(user), google: !hasPassword(user), lastActive: new Date().toISOString() }
  save([account, ...rememberedAccounts().filter((a) => a.email !== user.email)].slice(0, MOST))
}

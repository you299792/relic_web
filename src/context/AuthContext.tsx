import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { rememberAccount } from '../lib/accounts'
import { supabase } from '../lib/supabase'

interface AuthValue {
  user: User | null
  /** True until the saved session (if any) has been read. */
  loading: boolean
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<AuthValue>({ user: null, loading: true })

  useEffect(() => {
    // Reports the saved session first, then every sign in and sign out, in any tab
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) rememberAccount(session.user)
      setValue({ user: session?.user ?? null, loading: false })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

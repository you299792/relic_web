import { supabase } from './supabase'

// A code works once, and React can run an effect twice while developing
const exchanges = new Map<string, Promise<string | null>>()

/** True when Supabase or Google sent the browser here with a sign-in result. */
export function hasAuthResult(search: string): boolean {
  const params = new URLSearchParams(search)
  return params.has('code') || params.has('error') || params.has('error_description')
}

/** Turns the address Supabase redirected back to into a session. Returns an error message, or null. */
export function sessionFromSearch(search: string): Promise<string | null> {
  const params = new URLSearchParams(search)
  const failed = params.get('error_description') ?? params.get('error')
  if (failed) return Promise.resolve(failed)
  const code = params.get('code')
  if (!code) return Promise.resolve('This link is invalid or has expired.')

  let exchange = exchanges.get(code)
  if (!exchange) {
    exchange = supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) =>
        error ? 'This link has expired or was already used, or was opened in a different browser.' : null
      )
    exchanges.set(code, exchange)
  }
  return exchange
}

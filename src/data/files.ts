/** The files of items, kept in the same private bucket and paths as the app uses. */
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const BUCKET = 'item-files'
const SIGNED_SECONDS = 3600

const safeName = (name: string) => name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'file'

const thumbExt = (file: File) => {
  const fromName = /\.(jpe?g|png|webp|gif|heic|avif)$/i.exec(file.name)?.[0].toLowerCase()
  if (fromName) return fromName
  if (file.type === 'image/png') return '.png'
  if (file.type === 'image/webp') return '.webp'
  if (file.type === 'image/gif') return '.gif'
  return '.jpg'
}

export const filePath = (userId: string, itemId: string, fileId: string, name: string) =>
  `${userId}/${itemId}/${fileId}-${safeName(name)}`

export const thumbnailPath = (userId: string, itemId: string, file: File) =>
  `${userId}/${itemId}/thumb${thumbExt(file)}`

export async function uploadFile(path: string, file: File) {
  const contentType = file.type || 'application/octet-stream'
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType, upsert: true })
  if (error) throw new Error(`Couldn’t upload ${file.name}: ${error.message}`)
}

/** A failure is only logged: a leftover file is harmless. */
export async function removeFiles(paths: string[]) {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.warn('Could not delete stored files:', error.message)
}

// Reused while still valid, so a picture isn't fetched again on every page change
const links = new Map<string, { url: Promise<string | null>; at: number }>()

function signedUrl(path: string): Promise<string | null> {
  const saved = links.get(path)
  if (saved && Date.now() - saved.at < (SIGNED_SECONDS / 2) * 1000) return saved.url
  const url = supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_SECONDS)
    .then(({ data, error }) => {
      if (error) {
        console.warn(`Could not get a link for ${path}:`, error.message)
        links.delete(path)
        return null
      }
      return data.signedUrl
    })
  links.set(path, { url, at: Date.now() })
  return url
}

/** A temporary address for a stored file: undefined while loading, null if it can't be had. */
export function useSignedUrl(path?: string | null): string | null | undefined {
  const [result, setResult] = useState<{ path: string; url: string | null }>()

  useEffect(() => {
    if (!path) return
    let current = true
    void signedUrl(path).then((url) => current && setResult({ path, url }))
    return () => {
      current = false
    }
  }, [path])

  if (!path) return null
  return result?.path === path ? result.url : undefined
}

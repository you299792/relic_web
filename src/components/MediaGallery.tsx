import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, Download, ExternalLink, ImageOff, Play, X } from 'lucide-react'
import { useSignedUrl } from '../data/files'
import type { Attachment } from '../types/models'
import { formatBytes } from '../utils/attachments'

const isVideo = (file: Attachment) => !!file.mimeType?.startsWith('video/')
export const isMedia = (file: Attachment) => !!file.mimeType?.startsWith('image/') || isVideo(file)

function Tile({ file, className, onOpen }: { file: Attachment; className: string; onOpen: () => void }) {
  const url = useSignedUrl(file.path)

  return (
    <li className={`relative overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800 ${className}`}>
      <button type="button" onClick={onOpen} aria-label={`View ${file.name}`} className="group absolute inset-0 cursor-zoom-in">
        {url ? (
          isVideo(file) ? (
            <>
              <video src={url} preload="metadata" muted tabIndex={-1} className="pointer-events-none h-full w-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-950/70 text-white">
                  <Play size={20} fill="currentColor" />
                </span>
              </span>
            </>
          ) : (
            <img src={url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          )
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-xs font-semibold text-slate-400">
            <ImageOff size={20} />
            {!file.path ? 'Not uploaded yet' : url === null ? 'Couldn’t get this file' : 'Loading…'}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-slate-950/80 to-transparent px-3 pt-6 pb-2 text-left text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          {file.name}
        </span>
      </button>
    </li>
  )
}

const control = 'flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-bold text-white hover:bg-white/20'

/** One picture or video at a time, filling the screen. */
function Viewer({ files, index, onMove, onClose }: { files: Attachment[]; index: number; onMove: (index: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const file = files[index]
  const url = useSignedUrl(file.path)
  const step = (by: number) => onMove((index + by + files.length) % files.length)

  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    return () => element.close()
  }, [])

  const keys = (e: KeyboardEvent) => {
    // A video uses the arrows to skip through itself
    if ((e.target as Element).tagName === 'VIDEO') return
    if (e.key === 'ArrowLeft') step(-1)
    if (e.key === 'ArrowRight') step(1)
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Media viewer"
      onKeyDown={keys}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-slate-950 p-0 text-white backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate font-bold">{file.name}</p>
            <p className="text-xs text-slate-400">
              {index + 1} of {files.length}
              {file.size ? ` · ${formatBytes(file.size)}` : ''}
            </p>
          </div>
          {url && (
            <>
              <a href={url} target="_blank" rel="noreferrer" className={control}>
                <ExternalLink size={15} /> Open
              </a>
              <a href={`${url}&download=${encodeURIComponent(file.name)}`} className={control}>
                <Download size={15} /> Download
              </a>
            </>
          )}
          <button type="button" aria-label="Close viewer" onClick={onClose} className={control}>
            <X size={18} />
          </button>
        </div>

        {/* A press beside the picture closes it */}
        <div className="flex min-h-0 flex-1 items-center justify-center px-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
          {url ? (
            isVideo(file) ? (
              <video key={url} src={url} controls className="max-h-full max-w-full" />
            ) : (
              <img src={url} alt={file.name} className="max-h-full max-w-full object-contain" />
            )
          ) : (
            <p className="text-sm text-slate-400">
              {!file.path ? 'Not uploaded yet. Sync on your phone.' : url === null ? 'Couldn’t get this file.' : 'Loading…'}
            </p>
          )}
        </div>

        <div className="flex justify-center gap-4 p-4">
          <button type="button" aria-label="Previous" onClick={() => step(-1)} className={control}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" aria-label="Next" onClick={() => step(1)} className={control}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </dialog>
  )
}

/** Several pictures and videos side by side; clicking one opens it large. */
export default function MediaGallery({ files }: { files: Attachment[] }) {
  const [open, setOpen] = useState<number | null>(null)
  // Three: one large with two beside it. Two or four: pairs. More: a plain grid
  const three = files.length === 3
  const pairs = files.length === 2 || files.length === 4

  return (
    <>
      <ul className={`grid gap-2 ${three ? 'grid-cols-3' : pairs ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
        {files.map((file, index) => (
          <Tile
            key={file.id}
            file={file}
            className={three && index === 0 ? 'col-span-2 row-span-2' : pairs ? 'aspect-[4/3]' : 'aspect-square'}
            onOpen={() => setOpen(index)}
          />
        ))}
      </ul>
      {open !== null && files[open] && <Viewer files={files} index={open} onMove={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

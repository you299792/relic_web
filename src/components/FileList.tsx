import { Download, ExternalLink } from 'lucide-react'
import { useSignedUrl } from '../data/files'
import type { Attachment } from '../types/models'
import { formatBytes } from '../utils/attachments'
import MediaGallery, { isMedia } from './MediaGallery'

const action =
  'inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-500 hover:text-indigo-500'

/** "report.pdf" gives "PDF". */
const extension = (name: string) => /\.([a-z0-9]{1,4})$/i.exec(name)?.[1].toUpperCase() ?? 'FILE'

function FileRow({ file }: { file: Attachment }) {
  const url = useSignedUrl(file.path)
  const type = file.mimeType ?? ''

  return (
    <li className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {url && type.startsWith('image/') && <img src={url} alt={file.name} className="max-h-[32rem] w-full bg-slate-100 dark:bg-slate-950 object-contain" />}
      {url && type.startsWith('video/') && <video src={url} controls preload="metadata" className="max-h-[32rem] w-full" />}
      {url && type.startsWith('audio/') && <audio src={url} controls className="w-full p-4 pb-0" />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
          {extension(file.name)}
        </span>
        <span className="min-w-0 flex-1 basis-40">
          <span className="block break-words text-sm font-bold text-slate-800 dark:text-slate-100">{file.name}</span>
          <span className="block text-xs text-slate-400">{formatBytes(file.size)}</span>
        </span>
        {url ? (
          <span className="flex gap-2">
            <a href={url} target="_blank" rel="noreferrer" className={action}>
              <ExternalLink size={14} /> Open
            </a>
            {/* Storage sends the file as a download, under its own name, when asked this way */}
            <a href={`${url}&download=${encodeURIComponent(file.name)}`} className={action}>
              <Download size={14} /> Download
            </a>
          </span>
        ) : (
          <span className="text-xs text-slate-400">
            {!file.path ? 'Not uploaded yet. Sync on your phone.' : url === null ? 'Couldn’t get this file.' : 'Loading…'}
          </span>
        )}
      </div>
    </li>
  )
}

export default function FileList({ files }: { files: Attachment[] }) {
  const media = files.filter(isMedia)
  // A single picture is shown whole in its own row; two or more make a gallery
  const gallery = media.length > 1
  const rows = gallery ? files.filter((file) => !isMedia(file)) : files

  return (
    <div className="space-y-3">
      {gallery && <MediaGallery key={media[0].id} files={media} />}
      {rows.length > 0 && (
        <ul className="space-y-3">
          {rows.map((file) => (
            <FileRow key={file.id} file={file} />
          ))}
        </ul>
      )}
    </div>
  )
}

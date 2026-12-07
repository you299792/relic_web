import { Download, ExternalLink, Paperclip } from 'lucide-react'
import { useSignedUrl } from '../data/files'
import type { Attachment } from '../types/models'
import { formatBytes } from '../utils/attachments'

const action = 'inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400'

function FileRow({ file }: { file: Attachment }) {
  const url = useSignedUrl(file.path)
  const type = file.mimeType ?? ''

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {url && type.startsWith('image/') && <img src={url} alt={file.name} className="max-h-[32rem] w-full object-contain" />}
      {url && type.startsWith('video/') && <video src={url} controls preload="metadata" className="max-h-[32rem] w-full" />}
      {url && type.startsWith('audio/') && <audio src={url} controls className="w-full p-3 pb-0" />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <Paperclip size={16} className="shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-700 dark:text-slate-200">
          {file.name}
          <span className="ml-2 font-medium text-slate-400">{formatBytes(file.size)}</span>
        </span>
        {url ? (
          <>
            <a href={url} target="_blank" rel="noreferrer" className={action}>
              <ExternalLink size={15} /> Open
            </a>
            {/* Storage sends the file as a download, under its own name, when asked this way */}
            <a href={`${url}&download=${encodeURIComponent(file.name)}`} className={action}>
              <Download size={15} /> Download
            </a>
          </>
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
  return (
    <ul className="mt-8 space-y-3">
      {files.map((file) => (
        <FileRow key={file.id} file={file} />
      ))}
    </ul>
  )
}

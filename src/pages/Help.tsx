import { useState } from 'react'
import {
  Check, ChevronDown, Copy, Folder, KeyRound, Mail, Plus, RefreshCw, Rocket, Trash2, UserRound, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { MAX_ATTACHMENTS, MAX_FILE_BYTES, formatBytes } from '../utils/attachments'
import { RETENTION_DAYS } from '../utils/trash'

/** The same address the phone app gives. */
const SUPPORT_EMAIL = 'relicapplication3@gmail.com'

const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
const lift = 'transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-500/10'

const SHORTCUTS: { to: string; icon: LucideIcon; color: string; title: string; text: string }[] = [
  { to: '/items/new', icon: Plus, color: '#6366F1', title: 'Save something', text: 'Add a link, note or file' },
  { to: '/collections', icon: Folder, color: '#F59E0B', title: 'Organise', text: 'Make and fill folders' },
  { to: '/trash', icon: Trash2, color: '#EF4444', title: 'Restore', text: 'Bring back what you deleted' },
  { to: '/account', icon: KeyRound, color: '#10B981', title: 'Your account', text: 'Password and sign-in' },
]

// The phone app's questions, answered for how the website works, plus a few of its own
const TOPICS: { icon: LucideIcon; color: string; title: string; questions: [string, string][] }[] = [
  {
    icon: Rocket,
    color: '#6366F1',
    title: 'Getting started',
    questions: [
      ['Do I need an account?', 'On the website, yes: your archive is kept in your account. The phone app also works without one, saving everything on the phone.'],
      ['How do I add something?', 'Choose “New item” to save a link, a note or files. You can add tags and put it in a folder as you save it.'],
      ['How do I connect related items?', 'Open an item and choose “Add related item”. The Relations page shows how your items connect.'],
    ],
  },
  {
    icon: Folder,
    color: '#F59E0B',
    title: 'Organising and deleting',
    questions: [
      ['How do I put items in a folder?', 'Open the folder and choose “Add Items”, or use the ⋮ menu on an item.'],
      ['What does Hide do?', 'It keeps an item off Home and out of folders without deleting it. Hidden items are listed under Hidden, and Search still finds them.'],
      ['Can I get back something I deleted?', `Yes. Deleted items and folders go to Recently Deleted and are kept for ${RETENTION_DAYS} days. You can restore them or delete them forever from there.`],
    ],
  },
  {
    icon: RefreshCw,
    color: '#3B82F6',
    title: 'Sync and files',
    questions: [
      ['Why don’t I see something I saved on my phone?', 'Check that the phone is online, signed in to the same account and has finished syncing. Then reload this page.'],
      ['Why can’t I upload a file?', `Each file can be up to ${formatBytes(MAX_FILE_BYTES)}, and an item can hold up to ${MAX_ATTACHMENTS} files. Uploading also needs a connection and enough free storage.`],
      ['How do I open a PDF or document?', 'Open the item, then choose “Open” to view the file in a new tab, or “Download” to save a copy.'],
    ],
  },
  {
    icon: UserRound,
    color: '#10B981',
    title: 'Your account',
    questions: [
      ['I forgot my password.', 'On the sign-in page choose “Forgot password?”, enter your email, and open the link we send you in the same browser.'],
      ['What happens when I sign out?', 'Only this browser is signed out. Your items stay in your account, and the phone app stays signed in.'],
      ['How do I delete my account?', 'Go to your Account page and choose “Delete my account”. Read the warning there first if you also use the phone app.'],
    ],
  },
]

function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // The address is on screen to copy by hand
    }
  }

  return (
    <section className={`${panel} p-6`} style={{ backgroundImage: 'linear-gradient(160deg, #6366f126, transparent 60%)' }}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
        <Mail size={22} />
      </span>
      <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-slate-50">Still stuck?</h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
        Send us an email. It helps to say what you were doing, what happened, and which browser or phone you use.
      </p>
      <a href={`mailto:${SUPPORT_EMAIL}?subject=Relic%20support`} className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">
        <Mail size={16} /> Contact support
      </a>
      <button type="button" onClick={() => void copy()} className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-500 dark:text-slate-400">
        <span className="min-w-0 break-all">{copied ? 'Address copied' : SUPPORT_EMAIL}</span>
        {copied ? <Check size={14} className="shrink-0" /> : <Copy size={14} className="shrink-0" />}
      </button>
    </section>
  )
}

export default function Help() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Help &amp; Support</h1>
      <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">Answers to common questions</p>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {SHORTCUTS.map(({ to, icon: Icon, color, title, text }) => (
          <li key={to}>
            <Link to={to} className={`${panel} ${lift} block h-full p-5`}>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${color}26`, color }}>
                <Icon size={20} />
              </span>
              <span className="mt-3 block text-[15px] font-bold text-slate-900 dark:text-slate-100">{title}</span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          {TOPICS.map(({ icon: Icon, color, title, questions }) => (
            <section key={title} className={`${panel} overflow-hidden`}>
              <h2 className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 px-5 py-4 font-bold text-slate-900 dark:text-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}26`, color }}>
                  <Icon size={17} />
                </span>
                {title}
              </h2>
              {questions.map(([question, answer]) => (
                <details key={question} className="group border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-[15px] font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/50 [&::-webkit-details-marker]:hidden">
                    <span className="flex-1">{question}</span>
                    <ChevronDown size={18} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{answer}</p>
                </details>
              ))}
            </section>
          ))}
        </div>
        {/* Stays in view beside the questions */}
        <div className="lg:sticky lg:top-6">
          <Contact />
        </div>
      </div>
    </div>
  )
}

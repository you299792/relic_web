import {
  ArrowLeft, Ban, Compass, HardDrive, History, Image, Lock, Mail, ShieldCheck, Trash2, UserRound, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SUPPORT_EMAIL } from '../utils/support'
import { RETENTION_DAYS } from '../utils/trash'

const UPDATED = 'December 2026'

const panel = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'

const SUMMARY: { icon: LucideIcon; color: string; title: string; text: string }[] = [
  { icon: Ban, color: '#EF4444', title: 'No ads', text: 'And your data is never sold.' },
  { icon: Lock, color: '#10B981', title: 'Private to you', text: 'Only your account can read your items.' },
  { icon: ShieldCheck, color: '#6366F1', title: 'No tracking', text: 'No analytics or advertising cookies.' },
  { icon: Trash2, color: '#F59E0B', title: 'Yours to delete', text: 'Remove your account at any time.' },
]

// What the website does with data. The phone app's policy is on its own screen
const SECTIONS: { id: string; icon: LucideIcon; title: string; body: string[] }[] = [
  {
    id: 'account',
    icon: UserRound,
    title: 'Your account and items',
    body: [
      'The website needs an account. We store your email address and display name so you can sign in. If you sign in with Google, we receive your name and email address from Google.',
      'The items you save, such as links, notes, photos, videos and files, along with your tags, folders and relationships, are kept in your account so you can reach them here and on your phone. They are stored with Supabase, our backend provider, and protected so that only you can read or change them.',
    ],
  },
  {
    id: 'dont',
    icon: Ban,
    title: 'What we don’t do',
    body: [
      'We don’t sell your data, show ads, or share your saved items with anyone. The website has no analytics, advertising cookies or crash reporting.',
    ],
  },
  {
    id: 'discover',
    icon: Compass,
    title: 'Searching and Discover',
    body: [
      'The Search page also shows articles from the web. What you type there is sent to news services, such as Google News, dev.to and Hacker News, to find them.',
      'If you choose “For you”, your browser picks a few words that come up often in your tags, titles and notes, and sends those words to the same services. The items themselves are not sent.',
      'Most of these requests go through our server. Requests to dev.to and Hacker News go straight from your browser.',
    ],
  },
  {
    id: 'links',
    icon: Image,
    title: 'Links and pictures',
    body: [
      'Preview pictures for saved links and articles can load straight from the websites that host them, so those sites can see that your browser asked. Opening a link takes you to that site, which has its own policy.',
    ],
  },
  {
    id: 'browser',
    icon: HardDrive,
    title: 'Kept in your browser',
    body: [
      'Your browser keeps you signed in and remembers choices such as sorting, layout and the sidebar. It also keeps recent articles for a short while.',
      'For the “Sign in as” shortcuts it keeps the name and email of up to three accounts, even after you sign out. No password is kept. You can remove a shortcut on the sign-in page, which is worth doing on a shared computer.',
    ],
  },
  {
    id: 'deleting',
    icon: Trash2,
    title: 'Deleting your data',
    body: [
      `Items you delete are kept in Recently Deleted for ${RETENTION_DAYS} days. After that they are removed permanently the next time you use Relic. Signing out leaves your items in your account.`,
      `You can delete your account and everything stored with it on the Account page. If you can’t, email us at ${SUPPORT_EMAIL}.`,
    ],
  },
  {
    id: 'changes',
    icon: History,
    title: 'Changes to this policy',
    body: ['If this policy changes, the updated version will be shown here with a new date.'],
  },
]

function Policy() {
  return (
    <div className="mx-auto max-w-6xl">
      <section className={`${panel} flex flex-wrap items-center gap-5 p-6 sm:p-8`} style={{ backgroundImage: 'linear-gradient(135deg, #6366f126, transparent 65%)' }}>
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
          <ShieldCheck size={32} />
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Privacy Policy</h1>
          <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
            What the Relic website keeps, and what it sends elsewhere. Last updated {UPDATED}.
          </p>
        </div>
      </section>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {SUMMARY.map(({ icon: Icon, color, title, text }) => (
          <li key={title} className={`${panel} p-5`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${color}26`, color }}>
              <Icon size={20} />
            </span>
            <p className="mt-3 text-[15px] font-bold text-slate-900 dark:text-slate-100">{title}</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className={`${panel} p-3 lg:sticky lg:top-6`}>
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">On this page</p>
          {SECTIONS.map(({ id, title }) => (
            <a key={id} href={`#${id}`} className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800">
              {title}
            </a>
          ))}
        </nav>

        <div className="space-y-4">
          {SECTIONS.map(({ id, icon: Icon, title, body }) => (
            <section key={id} id={id} className={`${panel} scroll-mt-6 p-6`}>
              <h2 className="flex items-center gap-3 text-lg font-bold text-slate-900 dark:text-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                  <Icon size={17} />
                </span>
                {title}
              </h2>
              {body.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="flex flex-wrap items-center justify-center gap-2 py-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            <Mail size={15} /> Questions about your data?
            <a href={`mailto:${SUPPORT_EMAIL}?subject=Relic%20privacy`} className="font-bold break-all text-indigo-500 hover:underline">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

/** Inside the app for someone signed in. A visitor gets it with a way back to the front page. */
export default function Privacy() {
  const { user } = useAuth()
  if (user) return <Policy />

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-5 py-6 md:px-8">
      <header className="mx-auto mb-6 flex max-w-6xl items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/relic-logo.png" alt="" className="h-8 w-8 object-contain" />
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">Relic</span>
        </Link>
        <Link to="/" className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-indigo-500 dark:text-slate-400">
          <ArrowLeft size={16} /> Back to home
        </Link>
      </header>
      <Policy />
    </main>
  )
}

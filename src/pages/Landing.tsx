import type { ReactNode } from 'react'
import { ArrowRight, Check, FileText, FolderTree, Link as LinkIcon, Moon, Paperclip, Sun, Waypoints, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppWindow, Constellation, Devices, MINI, RelationMap, Shapes } from '../components/landing/Visuals'
import { useThemeMode } from '../hooks/useThemeMode'

const SECTIONS = [
  { href: '#about', label: 'About' },
  { href: '#features', label: 'Features' },
  { href: '#relations', label: 'Relations' },
  { href: '#phone', label: 'Phone app' },
]

const CORE: { icon: LucideIcon; color: string; title: string; text: string; href: string }[] = [
  { icon: LinkIcon, color: '#6366F1', title: 'Links', text: 'Pages to return to', href: '#features' },
  { icon: FileText, color: '#F59E0B', title: 'Notes', text: 'Ideas and snippets', href: '#features' },
  { icon: Paperclip, color: '#10B981', title: 'Files', text: 'Photos and documents', href: '#features' },
  { icon: FolderTree, color: '#06B6D4', title: 'Folders & tags', text: 'Sorted your way', href: '#features' },
  { icon: Waypoints, color: '#EC4899', title: 'Relations', text: 'Ideas, connected', href: '#relations' },
]

const YEAR = new Date().getFullYear()

const STEPS = [
  { title: 'Save it', text: 'Paste a link, write a note or drop in up to 10 files at once.' },
  { title: 'Sort it', text: 'Put it in a folder, give it a few tags, relate it to what you already have.' },
  { title: 'Find it', text: 'Search by any word, tag or folder name, on the web or on your phone.' },
]

const pill = 'group inline-flex items-center gap-2.5 rounded-full py-2 pr-2 pl-6 text-sm font-bold transition'
const dot = 'flex h-8 w-8 items-center justify-center rounded-full transition group-hover:translate-x-0.5'
const body = 'mt-4 leading-relaxed text-slate-600 dark:text-slate-400'
const wrap = 'mx-auto w-full max-w-6xl px-6'
const split = `${wrap} relative grid items-center gap-12 lg:grid-cols-2`
const tinted = 'bg-slate-50 dark:bg-slate-900/50'

function ThemeButtons() {
  const [mode, setMode] = useThemeMode()

  return (
    <div className="flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-lg shadow-indigo-950/5 dark:border-slate-800 dark:bg-slate-900" role="group" aria-label="Theme">
      <button
        type="button"
        onClick={() => setMode('light')}
        aria-label="Use light mode"
        aria-pressed={mode === 'light'}
        title="Light mode"
        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
          mode === 'light'
            ? 'bg-indigo-600 text-white'
            : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
        }`}
      >
        <Sun size={16} />
      </button>
      <button
        type="button"
        onClick={() => setMode('dark')}
        aria-label="Use dark mode"
        aria-pressed={mode === 'dark'}
        title="Dark mode"
        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
          mode === 'dark'
            ? 'bg-indigo-600 text-white'
            : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
        }`}
      >
        <Moon size={16} />
      </button>
    </div>
  )
}

function Heading({ eyebrow, children, light }: { eyebrow: string; children: ReactNode; light?: boolean }) {
  return (
    <>
      <p className={`text-sm font-extrabold tracking-widest uppercase ${light ? 'text-pink-300' : 'text-indigo-600 dark:text-indigo-400'}`}>{eyebrow}</p>
      <h2 className={`mt-2 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl ${light ? 'text-white' : 'text-indigo-950 dark:text-white'}`}>
        {children}
        <span className="text-indigo-500">.</span>
      </h2>
    </>
  )
}

function Ticks({ items, light }: { items: string[]; light?: boolean }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((item) => (
        <li key={item} className={`flex items-start gap-3 text-sm font-semibold ${light ? 'text-indigo-100' : 'text-slate-700 dark:text-slate-300'}`}>
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-white">
            <Check size={12} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  )
}

function Feature({ title, text, visual, highlight }: { title: string; text: string; visual: ReactNode; highlight?: boolean }) {
  return (
    <article
      className={`rounded-3xl p-6 shadow-xl transition hover:-translate-y-1 ${
        highlight ? 'bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-600/30' : 'bg-white dark:bg-slate-900 shadow-indigo-950/5'
      }`}
    >
      <div aria-hidden="true" className="flex h-14 items-center">{visual}</div>
      <h3 className={`mt-4 text-lg font-bold ${highlight ? '' : 'text-indigo-950 dark:text-white'}`}>{title}</h3>
      <p className={`mt-1.5 text-sm leading-relaxed ${highlight ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{text}</p>
    </article>
  )
}

/** The first page for someone who isn't signed in: what Relic is and what it does. */
export default function Landing() {
  return (
    <div className="overflow-x-clip bg-white dark:bg-slate-950">
      <header className="relative grid lg:min-h-[40rem] lg:grid-cols-2">
        <div className="relative flex flex-col bg-slate-50 dark:bg-slate-900 px-6 pt-6 pb-16 lg:items-end lg:pr-12 lg:pb-28">
          <Shapes />
          <div className="relative flex w-full max-w-[33rem] flex-1 flex-col">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5">
                <img src="/relic-logo.png" alt="" className="h-9 w-9 object-contain" />
                <span className="text-2xl font-extrabold tracking-tight text-indigo-950 dark:text-white">Relic</span>
              </span>
              <span className="flex items-center gap-2 text-sm font-bold lg:hidden">
                <ThemeButtons />
                <Link to="/login" className="text-indigo-600 dark:text-indigo-400">Sign in</Link>
                <Link to="/register" className="rounded-full bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">Register</Link>
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-center pt-12">
              <p className="text-lg font-medium text-slate-600 dark:text-slate-300">
                Your personal <span className="font-bold text-indigo-600 dark:text-indigo-400">archive</span>
              </p>
              <h1 className="mt-2 text-5xl leading-[1.05] tracking-tight text-indigo-950 dark:text-white sm:text-6xl">
                <span className="font-extrabold">Save it once.</span>
                <br />
                <span className="font-light">
                  Find it again<span className="text-indigo-500">.</span>
                </span>
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-600 dark:text-slate-400">
                Relic keeps your links, notes and files together, connects the ones that belong, and follows you from the web to your phone.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link to="/register" className={`${pill} bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700`}>
                  Get started
                  <span className={`${dot} bg-white text-indigo-600`}>
                    <ArrowRight size={16} />
                  </span>
                </Link>
                <a href="#about" className="text-sm font-bold text-indigo-950 dark:text-slate-200 hover:text-indigo-600">
                  See what it does
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex flex-col overflow-hidden bg-indigo-50 px-6 pt-6 pb-20 dark:bg-indigo-950 lg:px-4">
          {/* Large rings, cut off by the edges */}
          <div aria-hidden="true" className="absolute top-1/2 -left-44 h-80 w-80 rounded-full border-[44px] border-indigo-300/70 dark:border-indigo-600/60" />
          <div aria-hidden="true" className="absolute -top-40 -right-32 h-96 w-96 rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-600/30" />
          <Shapes className="text-indigo-400/25 dark:text-white/15" />
          <nav aria-label="Front page" className="relative hidden items-center gap-5 pl-4 text-sm font-semibold text-indigo-700 lg:flex lg:pr-2 dark:text-indigo-100">
            {SECTIONS.map(({ href, label }) => (
              <a key={href} href={href} className="whitespace-nowrap hover:text-indigo-950 dark:hover:text-white">{label}</a>
            ))}
            <ThemeButtons />
            <Link to="/login" className="ml-auto font-bold whitespace-nowrap text-indigo-950 hover:text-indigo-700 dark:text-white dark:hover:text-indigo-200">
              Sign in
            </Link>
            <Link to="/register" className="rounded-full bg-indigo-600 px-5 py-2.5 font-bold whitespace-nowrap text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400">
              Register
            </Link>
          </nav>
          <div className="relative flex flex-1 items-center">
            <Constellation adaptive />
          </div>
        </div>
      </header>

      {/* What it holds, overlapping the bottom of the header */}
      <div className={`${wrap} relative z-10 -mt-12`}>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl shadow-indigo-950/10 dark:ring-1 dark:ring-slate-800 sm:grid-cols-3 lg:grid-cols-5">
          {CORE.map(({ icon: Icon, color, title, text, href }) => (
            <li key={title}>
              <a href={href} className="group flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition group-hover:scale-110" style={{ background: color }}>
                  <Icon size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-indigo-950 dark:text-white">{title}</span>
                  <span className="block text-xs text-slate-400">{text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <main>
        <section id="about" className="relative py-24">
          <Shapes />
          <div className={split}>
            <div className="max-w-md">
              <Heading eyebrow="What is Relic">One home for what you want to keep</Heading>
              <p className={body}>
                Bookmarks pile up in the browser, ideas hide in a notes app and documents sit in a downloads folder. Relic puts them in
                one searchable archive, where each is a card you can open, edit, sort and connect.
              </p>
              <Ticks items={['Warns you before you save the same thing twice', 'Photos and videos open as a gallery', 'Private to your account']} />
              <Link to="/register" className={`${pill} mt-8 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300`}>
                Create your archive
                <span className={`${dot} bg-indigo-600 text-white`}>
                  <ArrowRight size={16} />
                </span>
              </Link>
            </div>
            <AppWindow />
          </div>
        </section>

        <section id="features" className={`relative py-24 ${tinted}`}>
          <Shapes />
          <div className={split}>
            {/* Two columns, one set lower than the other */}
            <div className="grid gap-5 max-lg:order-2 sm:grid-cols-2">
              <div className="space-y-5 sm:pt-10">
                <Feature title="Save anything" text="Links with their site, notes of any length, and files up to 50 MB each." visual={MINI.save} />
                <Feature title="Search it all" text="Any word, tag, file name or folder name finds it. Discover suggests new reading too." visual={MINI.find} />
              </div>
              <div className="space-y-5">
                <Feature highlight title="Connect ideas" text="Relate one item to another, then explore them as a map you can arrange." visual={MINI.connect} />
                <Feature title="Stay organized" text="Colored folders with subfolders, plus tags you can rename or delete." visual={MINI.organize} />
              </div>
            </div>
            <div className="max-w-md lg:justify-self-end">
              <Heading eyebrow="Features">Everything you need, nothing to maintain</Heading>
              <p className={body}>
                Saving takes a few seconds. Sorting is optional, and you can do it later. Deleted something by mistake? It waits in
                Recently Deleted for 30 days.
              </p>
            </div>
          </div>
        </section>

        <section id="relations" className="relative overflow-hidden border-y border-indigo-100 bg-indigo-50 py-24 dark:border-white/5 dark:bg-indigo-950">
          <div aria-hidden="true" className="absolute -right-40 -bottom-40 h-96 w-96 rounded-full border-[52px] border-indigo-300/50 dark:border-indigo-600/50" />
          <Shapes className="text-indigo-400/25 dark:text-white/15" />
          <div className={split}>
            <div className="max-w-md">
              <Heading eyebrow="Relations">See how your ideas connect</Heading>
              <p className="mt-4 leading-relaxed text-slate-600 dark:text-indigo-200">
                A folder says where something is. A relation says what it has to do with something else. Link the article to your note,
                the note to the survey, and the shape of your thinking appears.
              </p>
              <Ticks items={['Point at an item to light up its links', 'Search the map and filter by type', 'Drag things where you want them, and they stay']} />
            </div>
            <RelationMap adaptive />
          </div>
        </section>

        <section id="phone" className="relative py-24">
          <Shapes />
          <div className={split}>
            <div className="min-w-0 max-lg:order-2">
              <Devices />
            </div>
            <div className="max-w-md lg:justify-self-end">
              <Heading eyebrow="Web and phone">The same archive in your pocket</Heading>
              <p className={body}>
                Sign in with one account on the website and in the Relic phone app. What you save in one shows up in the other, folders,
                tags and relations included.
              </p>
              <Ticks items={['The phone app keeps working offline', 'Sign in with email or Google', 'Light and dark, following your device']} />
            </div>
          </div>
        </section>

        <section className={`py-24 ${tinted}`}>
          <div className={wrap}>
            <div className="text-center">
              <Heading eyebrow="How it works">Three small habits</Heading>
            </div>
            <ol className="relative mt-14 grid gap-10 md:grid-cols-3">
              {/* The dotted path joining the steps */}
              <li aria-hidden="true" className="absolute top-7 right-[16%] left-[16%] hidden border-t-2 border-dashed border-indigo-300 dark:border-indigo-800 md:block" />
              {STEPS.map(({ title, text }, index) => (
                <li key={title} className="relative text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-extrabold text-white shadow-lg shadow-indigo-600/30">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-indigo-950 dark:text-white">{title}</h3>
                  <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${wrap} py-20`}>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-linear-to-br from-indigo-600 to-violet-600 px-6 py-16 text-center text-white">
            <div aria-hidden="true" className="absolute -top-24 -left-16 h-64 w-64 rounded-full border-[36px] border-white/10" />
            <div aria-hidden="true" className="absolute -right-16 -bottom-24 h-64 w-64 rounded-full border-[36px] border-white/10" />
            <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">Start your archive today.</h2>
            <p className="relative mt-3 text-indigo-100">The next thing worth keeping is probably already open in a tab.</p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-5">
              <Link to="/register" className="rounded-full bg-white px-7 py-3 text-sm font-bold text-indigo-700 shadow-xl hover:bg-indigo-50">
                Create account
              </Link>
              <Link to="/login" className="text-sm font-bold text-white underline-offset-4 hover:underline">
                I already have one
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className={`${wrap} flex flex-wrap items-center gap-x-8 gap-y-3 py-8 text-sm font-semibold text-slate-500 dark:text-slate-400`}>
          <span className="flex items-center gap-2 font-extrabold text-indigo-950 dark:text-white">
            <img src="/relic-logo.png" alt="" className="h-6 w-6 object-contain" /> Relic
          </span>
          {SECTIONS.map(({ href, label }) => (
            <a key={href} href={href} className="hover:text-indigo-600">{label}</a>
          ))}
          <Link to="/login" className="hover:text-indigo-600">Sign in</Link>
          <Link to="/register" className="hover:text-indigo-600">Register</Link>
          <Link to="/privacy" className="hover:text-indigo-600">Privacy</Link>
          <span className="text-slate-400 sm:ml-auto">© {YEAR} Relic</span>
        </div>
      </footer>
    </div>
  )
}

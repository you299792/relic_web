import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Bookmark, BookmarkCheck, Briefcase, Clapperboard, Cpu, FlaskConical, Gamepad2, Globe, Heart, LayoutGrid,
  Music, PenTool, RefreshCw, Shirt, Sparkles, Star, TrendingUp, Trophy, Tv, type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { createItem, trashItem } from '../data/api'
import { useLibrary } from '../data/library'
import { restoreItem } from '../data/trash'
import {
  BATCH_SIZE,
  buildInterests,
  DISCOVER_CATEGORIES,
  FALLBACK_TOPICS,
  fetchCategoryFeed,
  fetchDiscoverFeed,
  loadSeen,
  markSeen,
  nextBatch,
  pickBatch,
  type DiscoverArticle,
  type DiscoverCategory,
} from '../services/discover'
import { normalizeUrl } from '../services/duplicate'
import { timeAgo } from '../utils/date'
import { isDeleted } from '../utils/trash'
import { toWebUrl } from '../utils/url'

interface Result {
  key: string
  articles: DiscoverArticle[]
  failed: boolean
}

const CATEGORY_ICONS: Record<DiscoverCategory, LucideIcon> = {
  all: LayoutGrid,
  trending: TrendingUp,
  movies: Clapperboard,
  gaming: Gamepad2,
  music: Music,
  sports: Trophy,
  anime: Tv,
  celebrity: Star,
  fashion: Shirt,
  tech: Cpu,
  design: PenTool,
  science: FlaskConical,
  business: Briefcase,
  world: Globe,
  foryou: Heart,
}

/** Stands in for a missing picture; one source always gets the same colors. */
const COVERS = ['from-indigo-500 to-violet-600', 'from-amber-400 to-orange-600', 'from-emerald-400 to-teal-600', 'from-pink-500 to-rose-600', 'from-sky-400 to-blue-600']
const cover = (source: string) => COVERS[[...source].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COVERS.length]

function ArticleCard({ article, featured, saved, busy, onToggle }: { article: DiscoverArticle; featured: boolean; saved: boolean; busy: boolean; onToggle: () => void }) {
  const [broken, setBroken] = useState(false)
  // Feeds are other people's data: only a normal web address is ever followed
  const href = toWebUrl(article.url)

  return (
    <li
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-xl ${
        featured ? 'col-span-full md:min-h-72 md:flex-row' : ''
      }`}
    >
      <div className={`relative shrink-0 overflow-hidden ${featured ? 'h-52 md:h-auto md:w-3/5' : 'h-40'}`}>
        {article.image && !broken ? (
          <img
            src={article.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`absolute inset-0 flex items-center justify-center bg-linear-to-br text-5xl font-extrabold uppercase text-white/80 ${cover(article.source)}`}>
            {article.source.charAt(0)}
          </div>
        )}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col ${featured ? 'p-6 md:justify-center' : 'p-4'}`}>
        <p className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <span className="min-w-0 truncate text-indigo-500 dark:text-indigo-400">{article.source}</span>
          <span className="shrink-0">{timeAgo(article.publishedAt)}</span>
        </p>
        <h3 className={`mt-2 break-words font-bold leading-snug text-slate-900 dark:text-slate-100 ${featured ? 'line-clamp-4 text-2xl' : 'line-clamp-3'}`}>
          {href ? (
            // Stretched over the whole card
            <a href={href} target="_blank" rel="noreferrer" className="after:absolute after:inset-0">{article.title}</a>
          ) : (
            article.title
          )}
        </h3>
        {article.summary && (
          <p className={`mt-2 break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400 ${featured ? 'line-clamp-4' : 'line-clamp-2'}`}>
            {article.summary}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={onToggle}
        aria-pressed={saved}
        aria-label={saved ? 'Remove from saved' : 'Save to Relic'}
        title={saved ? 'Remove from saved' : 'Save to Relic'}
        className={`absolute top-3 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-md disabled:opacity-40 ${
          saved ? 'bg-indigo-600 text-white' : 'bg-white/90 dark:bg-slate-950/80 text-slate-600 dark:text-slate-200 hover:text-indigo-500'
        }`}
      >
        {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
      </button>
    </li>
  )
}

/** Articles from the web: by category, or matching what is being searched for. */
export default function Discover({ query }: { query: string }) {
  const { user } = useAuth()
  const { items, reload } = useLibrary()
  const [category, setCategory] = useState<DiscoverCategory>('all')
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState<Result>()
  const [shown, setShown] = useState<DiscoverArticle[]>([])
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreFailed, setMoreFailed] = useState(false)
  const [done, setDone] = useState(false)
  const [busyUrl, setBusyUrl] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const sentinel = useRef<HTMLDivElement>(null)
  const shownRef = useRef<DiscoverArticle[]>([])
  const seenRef = useRef<Set<string>>(new Set())
  const loadingMoreRef = useRef(false)
  const pageRef = useRef(0)

  const text = query.trim()
  const live = items.filter((i) => !isDeleted(i))
  // A string, so saving an article doesn't reload the feed unless the interests really change
  const topics = (text ? [text] : category === 'foryou' ? buildInterests(live) : []).join('\n')
  const key = text ? `q:${text}#${refresh}` : `${category}:${category === 'foryou' ? topics : ''}#${refresh}`
  const keyRef = useRef(key)
  useLayoutEffect(() => {
    keyRef.current = key
  }, [key])
  const loading = result?.key !== key

  const showArticles = useCallback((articles: DiscoverArticle[]) => {
    shownRef.current = articles
    setShown(articles)
  }, [])

  useEffect(() => {
    let current = true
    // Waits for typing to pause
    const timer = setTimeout(
      () => {
        const request =
          text || category === 'foryou'
            ? fetchDiscoverFeed(topics ? topics.split('\n') : FALLBACK_TOPICS)
            : fetchCategoryFeed(category, refresh > 0)
        request.then(async (articles) => {
          const seen = text ? new Set<string>() : await loadSeen(category)
          if (!current) return
          const first = pickBatch(articles, seen)
          if (!text) markSeen(category, seen, first.map((article) => article.id))
          seenRef.current = seen
          pageRef.current = 0
          showArticles(first)
          setDone(false)
          setMoreFailed(false)
          loadingMoreRef.current = false
          setLoadingMore(false)
          setResult({ key, articles, failed: false })
        }).catch((err) => {
          console.warn('Could not load articles:', err)
          if (current) {
            showArticles([])
            setDone(true)
            setResult({ key, articles: [], failed: true })
          }
        })
      },
      text ? 500 : 0
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [key, text, category, topics, refresh, showArticles])

  const fetchPool = useCallback(
    (page: number) => text || category === 'foryou'
      ? fetchDiscoverFeed(topics ? topics.split('\n') : FALLBACK_TOPICS, page)
      : fetchCategoryFeed(category, true, page),
    [text, category, topics],
  )

  const loadMore = useCallback(async () => {
    if (loading || !result || result.failed || done || loadingMoreRef.current) return
    loadingMoreRef.current = true
    setLoadingMore(true)
    setMoreFailed(false)
    const activeKey = key
    try {
      const shownIds = new Set(shownRef.current.map((article) => article.id))
      let next = nextBatch(result.articles, shownIds, seenRef.current, BATCH_SIZE)

      if (next.length === 0) {
        let attempts = 0
        let fresh: DiscoverArticle[] = []
        while (next.length === 0 && attempts < 3) {
          const page = pageRef.current + 1
          fresh = await fetchPool(page)
          if (keyRef.current !== activeKey) return
          pageRef.current = page
          setResult({ key: activeKey, articles: fresh, failed: false })
          next = nextBatch(fresh, shownIds, seenRef.current, BATCH_SIZE)
          attempts += 1
          if (fresh.length === 0) break
        }
      }

      if (keyRef.current !== activeKey) return
      if (next.length === 0) {
        setDone(true)
      } else {
        if (!text) markSeen(category, seenRef.current, next.map((article) => article.id))
        showArticles([...shownRef.current, ...next])
      }
    } catch (err) {
      console.warn('Could not load more articles:', err)
      if (keyRef.current === activeKey) setMoreFailed(true)
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }, [loading, result, done, key, fetchPool, text, category, showArticles])

  useEffect(() => {
    const node = sentinel.current
    if (!node || loading || done || moreFailed || result?.key !== key) return

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) void loadMore()
        },
        { rootMargin: '500px 0px' },
      )
      observer.observe(node)
      return () => observer.disconnect()
    }

    const checkPosition = () => {
      if (node.getBoundingClientRect().top <= window.innerHeight + 500) void loadMore()
    }
    window.addEventListener('scroll', checkPosition, { passive: true })
    window.addEventListener('resize', checkPosition)
    checkPosition()
    return () => {
      window.removeEventListener('scroll', checkPosition)
      window.removeEventListener('resize', checkPosition)
    }
  }, [loading, loadingMore, shown.length, done, moreFailed, result, key, loadMore])

  const copies = (url: string) => items.filter((i) => i.url && normalizeUrl(i.url) === normalizeUrl(url))

  const toggle = async (article: DiscoverArticle) => {
    if (!user || busyUrl) return
    setBusyUrl(article.url)
    setSaveFailed(false)
    try {
      const same = copies(article.url)
      const savedCopies = same.filter((i) => !isDeleted(i))
      // Removed earlier: bring that item back, with its edits and relationships
      const removed = same
        .filter((i) => isDeleted(i) && !i.deletedWith)
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))[0]
      if (savedCopies.length > 0) await Promise.all(savedCopies.map((i) => trashItem(i.id)))
      else if (removed) await restoreItem(removed.id)
      else {
        await createItem(user.id, {
          category: 'link',
          title: article.title,
          url: article.url,
          source: article.source,
          note: article.summary,
          image: article.image,
          tags: [...new Set([article.topic.toLowerCase(), ...article.tags.map((t) => t.toLowerCase())])].slice(0, 4),
        })
      }
    } catch (err) {
      console.error('Failed to save the article:', err)
      setSaveFailed(true)
    }
    await reload()
    setBusyUrl(null)
  }

  const label = DISCOVER_CATEGORIES.find((c) => c.key === category)?.label

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
          <Sparkles size={20} />
        </span>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          {text ? 'From the web' : category === 'foryou' ? 'Discover for you' : category === 'all' ? 'Discover' : label}
        </h2>
        <button
          type="button"
          onClick={() => setRefresh((n) => n + 1)}
          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-500"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {!text && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] xl:flex-wrap">
          {DISCOVER_CATEGORIES.map((option) => {
            const Icon = CATEGORY_ICONS[option.key]
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={category === option.key}
                onClick={() => setCategory(option.key)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  category === option.key
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                <Icon size={13} />
                {option.label}
              </button>
            )
          })}
        </div>
      )}

      {saveFailed && <p role="alert" className="mb-3 text-sm text-red-500">Couldn’t save that. Try again.</p>}
      {loading ? (
        // The shape of what is coming
        <div role="status" aria-label="Loading articles" className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-900" />
          ))}
        </div>
      ) : result.failed ? (
        <p className="text-sm text-slate-400">Couldn’t load articles. Check your connection, then refresh.</p>
      ) : result.articles.length === 0 ? (
        <p className="text-sm text-slate-400">No articles found.</p>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((article, index) => (
              <ArticleCard
                key={article.id}
                article={article}
                featured={index === 0}
                saved={copies(article.url).some((i) => !isDeleted(i))}
                busy={busyUrl === article.url}
                onToggle={() => void toggle(article)}
              />
            ))}
          </ul>
          {loadingMore && <p role="status" className="mt-5 text-center text-sm text-slate-400">Loading more articles…</p>}
          {moreFailed && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
              <p>Couldn’t load more articles.</p>
              <button type="button" onClick={() => { setMoreFailed(false); void loadMore() }} className="cursor-pointer font-bold text-indigo-600 hover:underline dark:text-indigo-400">
                Try again
              </button>
            </div>
          )}
          {done && shown.length > 0 && (
            <p className="mt-5 text-center text-sm text-slate-400">You’ve reached the end of the available articles.</p>
          )}
          {!done && !moreFailed && <div ref={sentinel} aria-hidden="true" className="h-px" />}
        </>
      )}
    </section>
  )
}

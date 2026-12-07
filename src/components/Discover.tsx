import { useEffect, useState } from 'react'
import { Bookmark, BookmarkCheck, RefreshCw, Sparkles } from 'lucide-react'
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

function ArticleCard({ article, saved, busy, onToggle }: { article: DiscoverArticle; saved: boolean; busy: boolean; onToggle: () => void }) {
  const [broken, setBroken] = useState(false)
  // Feeds are other people's data: only a normal web address is ever followed
  const href = toWebUrl(article.url)

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {article.image && !broken && (
        <img src={article.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-36 w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-3 font-bold text-slate-900 dark:text-slate-100">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer" className="hover:underline">{article.title}</a>
          ) : (
            article.title
          )}
        </h3>
        {article.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{article.summary}</p>}
        <div className="mt-auto flex items-center gap-2 pt-3 text-xs font-semibold text-slate-400">
          <span className="min-w-0 truncate">{article.source}</span>
          <span className="shrink-0">{timeAgo(article.publishedAt)}</span>
          <button
            type="button"
            disabled={busy}
            onClick={onToggle}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save to Relic'}
            title={saved ? 'Remove from saved' : 'Save to Relic'}
            className={`ml-auto shrink-0 cursor-pointer disabled:opacity-40 ${saved ? 'text-indigo-500' : 'text-slate-400'}`}
          >
            {saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
          </button>
        </div>
      </div>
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
  const [count, setCount] = useState(BATCH_SIZE)
  const [busyUrl, setBusyUrl] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  const text = query.trim()
  const live = items.filter((i) => !isDeleted(i))
  // A string, so saving an article doesn't reload the feed unless the interests really change
  const topics = (text ? [text] : category === 'foryou' ? buildInterests(live) : []).join('\n')
  const key = text ? `q:${text}#${refresh}` : `${category}:${category === 'foryou' ? topics : ''}#${refresh}`

  useEffect(() => {
    let current = true
    // Waits for typing to pause
    const timer = setTimeout(
      () => {
        const request =
          text || category === 'foryou'
            ? fetchDiscoverFeed(topics ? topics.split('\n') : FALLBACK_TOPICS)
            : fetchCategoryFeed(category, refresh > 0)
        request.then(
          (articles) => {
            if (!current) return
            setResult({ key, articles, failed: false })
            setCount(BATCH_SIZE)
          },
          (err) => {
            console.warn('Could not load articles:', err)
            if (current) setResult({ key, articles: [], failed: true })
          }
        )
      },
      text ? 500 : 0
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [key, text, category, topics, refresh])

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

  const loading = result?.key !== key
  const label = DISCOVER_CATEGORIES.find((c) => c.key === category)?.label

  return (
    <section className="mt-10">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={18} className="text-indigo-500" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          {text ? 'From the web' : category === 'foryou' ? 'Discover for you' : category === 'all' ? 'Discover' : label}
        </h2>
        <button type="button" aria-label="Refresh feed" onClick={() => setRefresh((n) => n + 1)} className="ml-auto cursor-pointer text-slate-400 hover:text-indigo-500">
          <RefreshCw size={16} />
        </button>
      </div>

      {!text && (
        <div className="mb-4 flex flex-wrap gap-2">
          {DISCOVER_CATEGORIES.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={category === option.key}
              onClick={() => setCategory(option.key)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold ${
                category === option.key ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {saveFailed && <p role="alert" className="mb-3 text-sm text-red-500">Couldn’t save that. Try again.</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading articles…</p>
      ) : result.failed ? (
        <p className="text-sm text-slate-400">Couldn’t load articles. Check your connection, then refresh.</p>
      ) : result.articles.length === 0 ? (
        <p className="text-sm text-slate-400">No articles found.</p>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.articles.slice(0, count).map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                saved={copies(article.url).some((i) => !isDeleted(i))}
                busy={busyUrl === article.url}
                onToggle={() => void toggle(article)}
              />
            ))}
          </ul>
          {count < result.articles.length && (
            <button type="button" onClick={() => setCount((c) => c + BATCH_SIZE)} className="mx-auto mt-5 block cursor-pointer rounded-full bg-indigo-600 px-5 py-2 text-sm font-bold text-white">
              Load more
            </button>
          )}
        </>
      )}
    </section>
  )
}

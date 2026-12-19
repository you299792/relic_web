# Relic Web System Architecture

## Scope

This document describes the Relic website only. The mobile application is outside this architecture.

## System overview

The website is a React single-page application served as static files. It uses Supabase for authentication, relational data and private file storage. The browser communicates directly with Supabase using the public publishable key; row-level security (RLS) controls access to user-owned data. Supabase Edge Functions provide authenticated account deletion and a restricted proxy for RSS feeds that browsers cannot request directly.

```mermaid
flowchart LR
    person[User]

    subgraph web["Website delivery"]
        host["Static host<br/>Render or equivalent"]
        spa["Built Vite app<br/>HTML, CSS, JavaScript"]
    end

    subgraph browser["User's browser"]
        app["React application"]
        router["React Router<br/>public and signed-in routes"]
        authState["AuthProvider"]
        libraryState["LibraryProvider"]
        pages["Pages and UI components"]
        dataLayer["Data and service modules"]
        local["Browser storage<br/>theme, preferences, seen IDs"]
    end

    subgraph supabase["Supabase project"]
        auth["Supabase Auth<br/>email/password and Google OAuth"]
        db["Postgres<br/>RLS-protected tables"]
        storage["Private Storage bucket<br/>item-files"]
        feedFn["feed Edge Function<br/>authenticated, host allowlist"]
        accountFn["delete-account Edge Function"]
    end

    subgraph providers["External article providers"]
        rss["RSS and Google feeds"]
        apis["dev.to and Hacker News APIs"]
    end

    person --> host
    host --> spa
    spa --> app
    app --> router
    router --> authState
    router --> pages
    pages --> libraryState
    pages --> dataLayer
    libraryState --> dataLayer
    app <--> local

    authState <--> auth
    dataLayer <--> db
    dataLayer <--> storage
    dataLayer --> feedFn
    feedFn --> rss
    dataLayer --> apis
    dataLayer --> accountFn
    auth --> db
```

## Application layers

### Website delivery

Vite builds the application into `dist/`. A static host serves those assets over HTTPS and must rewrite application routes to `index.html` so React Router can resolve direct links such as `/search` and `/collections`.

### Browser application

`src/main.tsx` creates the React root and wraps the app with:

1. `BrowserRouter` for client-side navigation.
2. `AuthProvider` for the current Supabase user and session state.
3. `DialogProvider` for application dialogs.
4. `App` for route selection and authentication guards.

`App` serves the public landing and authentication pages to signed-out visitors and mounts the signed-in application through `Layout`. `Layout` owns `LibraryProvider`, which loads archive records into shared client state.

The pages and components are organized by user-facing area:

- **Archive:** Home, item creation, item details and editing.
- **Search and Discover:** local archive search, filters, tags and external article feeds.
- **Organization:** folders, nested collections and tags.
- **Connections:** item relationships and the interactive graph.
- **Recovery:** hidden items and Recently Deleted.
- **Account and public information:** account settings, help, about and privacy.

The shared item grid supports selecting all currently displayed results and applying batch move, hide/unhide, and soft-delete actions.

### Data and service modules

The browser-side data layer is under `src/data/`, `src/services/` and `src/lib/`.

- `src/lib/supabase.ts` creates the Supabase client from `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `src/data/api.ts` reads and writes archive, folder, tag, relationship and graph-position records.
- `src/data/library.tsx` loads the signed-in user's library and shares it with pages through React context. Database reads are paged in batches of 1,000 rows.
- `src/data/files.ts` uploads and removes objects in the private storage bucket and creates temporary signed URLs for viewing.
- `src/data/trash.ts` coordinates restore, permanent deletion and expiration behavior.
- `src/services/discover.ts` fetches, parses, filters, caches and paginates article feeds.
- `src/services/sync-rows.ts` converts between application models and database rows.
- `src/utils/` contains client-side search, sorting, URL, attachment and trash helpers.

The browser performs archive search and filtering against the library state already loaded into the application. Supabase remains the source of truth; client-side preferences and caches do not replace database records.

## Supabase components

### Authentication

Supabase Auth handles email/password and optional Google OAuth. The client uses PKCE. `AuthProvider` listens for auth-state changes and the route layer uses that state to guard signed-in pages.

### Postgres

The principal tables are:

| Table | Responsibility |
|---|---|
| `profiles` | Account profile and user defaults |
| `items` | Links, notes, files, soft deletion and hidden state |
| `collections` | Folders, nesting and folder soft deletion |
| `tags` | User-owned tag names |
| `item_tags` | Item-to-tag assignments |
| `item_links` | Relationships between items |
| `graph_positions` | Saved graph coordinates |

RLS policies must restrict each user's records to their own `auth.uid()`. Database triggers create profiles on registration and maintain update timestamps.

### File storage

Uploaded files and thumbnails are stored in the private `item-files` bucket using user-scoped paths. The browser uploads and deletes objects through the Supabase client. Files are read with time-limited signed URLs; they are not made publicly accessible.

### Edge Functions

- **`feed`:** Requires an authenticated user and fetches only approved feed hosts. Redirect destinations are checked against the host allowlist. It enables the website to retrieve RSS feeds that do not permit browser cross-origin requests.
- **`delete-account`:** Performs authenticated account deletion and associated cleanup.

Edge Functions are deployed to Supabase separately from the static website and must use the same Supabase project as the web client's environment variables.

## Main data flows

### Sign-in and initial load

1. The browser loads the SPA and initializes the Supabase client.
2. Supabase Auth restores or creates the session.
3. `AuthProvider` publishes the signed-in user.
4. `App` routes the user to the signed-in layout.
5. `LibraryProvider` reads the user's records from Postgres. RLS applies to each request.
6. Pages use the shared library state and call `reload` after data mutations.

The library reloads on startup and when the browser tab regains focus, allowing the website to pick up changes made elsewhere.

### Creating an item with files

1. The user selects files and enters item details.
2. The browser uploads files to user-scoped paths in the private Storage bucket.
3. The browser inserts the item and related tag records into Postgres.
4. If the database write fails, newly uploaded objects are removed where possible.
5. The library reloads and the new item appears in the UI.

### Discovering an article

1. The browser requests a category feed or builds interest terms from saved tags, titles and notes.
2. dev.to and Hacker News are requested directly; RSS sources are requested through the authenticated `feed` Edge Function.
3. The service normalizes and deduplicates results, then appends batches as the user scrolls.
4. Providers that support pagination can supply further pages. RSS sources are limited to the entries made available by their publishers.
5. Search terms and derived interest terms are sent to the relevant external article providers; the full archive is not uploaded.

### Deleting and restoring

Deleting an item or folder marks its database record with soft-delete metadata. Recently Deleted reads those records and offers restore or permanent deletion. Expired records are purged according to the retention period. Permanent deletion also removes dependent records and stored files through application operations.

## Browser persistence

The browser stores presentation and convenience state such as the theme, layout preferences, recent searches and recently seen Discover IDs. This state is local to the browser. Account data, folders, tags, relationships and uploaded files are stored in Supabase.

## Security boundaries

- The publishable key is intended for browser use; it is not a service-role key.
- RLS and Storage policies, not route guards, enforce access to user-owned data.
- The `item-files` bucket is private; temporary signed URLs grant time-limited access.
- The `feed` function requires authentication and restricts fetches to an explicit host allowlist.
- Never put a Supabase service-role key or private OAuth secret in frontend environment variables or source control.

## Deployment configuration

The website deployment needs:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- SPA fallback routing to `index.html`
- Production auth callback and password-reset URLs allowlisted in Supabase

The Supabase project separately needs the schema, RLS and Storage policies, and the `feed` and `delete-account` Edge Functions. A successful static-site deployment does not confirm that the Supabase components are deployed or configured.

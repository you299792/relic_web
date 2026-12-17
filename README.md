# Relic

Relic is a private, searchable personal archive for links, notes, photos, videos and documents. The web application keeps a user's archive synchronized through Supabase and provides tools to save, organize, search, connect and recover items. Discover feeds surface articles from the web alongside archive search, while the responsive interface supports desktop and mobile browsers.

Relic is designed to keep bookmarks, ideas and documents together without requiring users to maintain a complex filing system.

## Screenshots

### Landing page

![Relic landing page in dark mode](docs/screenshots/landing-dark.png)

### Sign in

![Relic sign-in page in dark mode](docs/screenshots/sign-in-dark.png)

### Sign up

![Relic sign-up page in dark mode](docs/screenshots/sign-up-dark.png)

These screenshots show the real interface in dark mode. Signed-in dashboard screenshots require data from a connected Supabase account.

## Features

### Archive

- Save web links with their URL, source, preview image and available metadata.
- Create, edit and search text notes.
- Attach up to 10 files to one item, with a 50 MB per-file limit.
- Detect likely duplicate links and files before saving.
- View images and videos in galleries and preview supported documents.
- Open or download private uploads through signed Supabase Storage URLs.
- Copy item links and preview thumbnails.

### Organization

- Create top-level and nested folders, including from the Collections page.
- Choose a custom folder color and sort folder views.
- Place an item in a folder and organize it with tags.
- Rename or remove tags across the archive.
- Hide items from Home and folder views without deleting them; manage them on the Hidden page.

### Search and discovery

- Search saved titles, notes, URLs, sources, tags and folder names.
- Filter archive results by links, notes, files, images or videos.
- Keep recent searches in the browser and browse popular tags.
- Browse Discover categories including Movies & TV, Gaming, Music, Sports, Anime, Celebrity, Fashion, Tech, Design, Science, Business and World.
- View a combined All feed or get For you recommendations based on terms derived from saved-item tags, titles and notes.
- Load more Discover articles automatically while scrolling. Dev.to and Hacker News results use provider pagination where available; RSS feeds are limited to the entries their publishers provide.
- Save or remove a discovered article from the archive using its bookmark control.

### Relations

- Relate an item to multiple other items.
- Explore relationships in an interactive graph with search, highlighting and category filters.
- Arrange graph nodes by dragging them; positions persist between visits.
- Reset the graph layout and find items that are not connected yet.

### Recently Deleted

- Keep deleted items and folders for 30 days before automatic expiration.
- Open a deleted item to view its details and image previews; open images in a full-screen viewer.
- Restore or permanently delete individual items and folder groups.
- Restore all entries or select multiple entries for bulk restore or deletion.

### Accounts and appearance

- Sign in with email and password or Google.
- Register, request a password-reset email, and change or remove a password.
- Sign out of the website without signing out of the phone app.
- Delete an account and its associated data.
- Choose light, dark or system appearance; theme controls are available on public and authentication pages as well as in the signed-in application.

### Public pages

- Product landing page with feature and phone-app information.
- Help and support center with searchable FAQ sections.
- About page with live archive statistics and a privacy policy.
- Account, sign-in, registration, password-reset and recovery pages.

## Technology

- React 19
- TypeScript
- Vite 8
- React Router 7
- Tailwind CSS 4
- Supabase Authentication, Postgres and Storage
- D3 Force
- Lucide React
- Oxlint

## System architecture

The website's browser application, Supabase services, data flows, security boundaries and deployment responsibilities are described in [System Architecture](docs/system-architecture.md). The diagram and documentation cover the website only.

### Saving an item with files

```mermaid
sequenceDiagram
    actor User
    participant Form as ItemForm
    participant Page as NewItem page
    participant API as Data API
    participant Storage as Supabase Storage
    participant DB as Supabase Postgres
    participant Library as LibraryProvider
    participant Router as React Router

    User->>Form: Enter item details and select files
    Form->>Page: Submit validated values
    Page->>API: createFileItem(userId, input)
    API->>API: Generate item ID and attachment paths
    loop For each selected file
        API->>Storage: Upload to private item-files bucket
        Storage-->>API: Confirm upload
    end
    API->>DB: Insert item and attachment metadata
    DB->>DB: Check database policies
    DB-->>API: Confirm item row
    API->>DB: Upsert tags and assign item tags
    DB-->>API: Confirm tag assignments
    API-->>Page: Return item ID
    Page->>Library: reload()
    Library->>DB: Read the user's library
    DB-->>Library: Return rows allowed by RLS
    Library-->>Page: Update shared library state
    Page->>Router: Navigate to the new item
    Router-->>User: Show the saved item
```

## Project structure

```text
docs/               Screenshots and system architecture
src/
├── components/       Shared UI, dialogs, menus, forms and visual components
│   └── landing/      Landing-page artwork and illustration components
├── context/          Authentication context
├── data/             Library state and Supabase CRUD operations
├── hooks/            Theme, graph position and recent-search hooks
├── lib/              Supabase client and authentication utilities
├── pages/            Route-level screens
├── services/         Sync row conversion and Discover article services
├── types/            Shared application models
└── utils/            Search, sorting, attachments, trash and URL helpers
```

## Requirements

- Node.js 20 or newer
- npm
- A Supabase project
- A configured Supabase database matching the application's tables
- A private Supabase Storage bucket for uploaded files
- The `feed` Supabase Edge Function for RSS sources used by Discover
- Google OAuth credentials when Google sign-in is enabled

## Local setup

### 1. Install dependencies

```powershell
cd C:\Users\Acer\Desktop\Relic\relic_web
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Both values are exposed to browser code and must be the public Supabase project URL and publishable key, not a secret service-role key.

The Supabase client is created in [`src/lib/supabase.ts`](src/lib/supabase.ts). If the environment variables are missing, the app intentionally throws a startup error.

### 3. Configure authentication

In Supabase:

1. Enable Email authentication.
2. Enable Google OAuth if Google sign-in should be available.
3. Add the local and deployed callback URLs to the allowed redirect URLs.
4. Set the confirmation and password-reset redirects to pages under this application.
5. Enable the profile/account database trigger required by the app if it is not already installed.
6. Configure Supabase Auth password strength for server-side enforcement. The strongest built-in policy also requires a lowercase letter; the web forms themselves require at least 8 characters, an uppercase letter, a number and a special character.

The app uses PKCE flow and handles authentication links itself.

### 4. Start the development server

```powershell
npm run dev
```

Vite prints the local URL, commonly `http://localhost:5173`.

## Supabase schema

The complete schema and Edge Functions are included in this repository:

- [`supabase/schema.sql`](supabase/schema.sql) - full baseline schema
- [`supabase/migrations/`](supabase/migrations/) - ordered migrations
- [`supabase/functions/feed/index.ts`](supabase/functions/feed/index.ts) - allowlisted article feed proxy
- [`supabase/functions/delete-account/index.ts`](supabase/functions/delete-account/index.ts) - authenticated account deletion
- [`supabase/config.toml`](supabase/config.toml) - local Supabase CLI defaults

### Entity relationship diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK
        text display_name
        text avatar_url
        boolean dark_mode
        boolean notifications
        boolean cloud_sync_enabled
        timestamptz created_at
        timestamptz updated_at
    }

    COLLECTIONS {
        uuid id PK
        uuid user_id FK
        text name
        text color
        uuid parent_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
        uuid deleted_with FK
    }

    ITEMS {
        uuid id PK
        uuid user_id FK
        item_category category
        item_type type
        text title
        text source
        text url
        text note
        text image_url
        text file_path
        text thumbnail_path
        text file_name
        bigint file_size
        text mime_type
        jsonb attachments
        uuid collection_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
        uuid deleted_with FK
        timestamptz hidden_at
        tsvector search_vector
    }

    TAGS {
        uuid id PK
        uuid user_id FK
        text name
        timestamptz created_at
    }

    ITEM_TAGS {
        uuid user_id FK
        uuid item_id PK
        uuid tag_id PK
    }

    ITEM_LINKS {
        uuid id PK
        uuid user_id FK
        uuid from_id FK
        uuid to_id FK
        timestamptz created_at
    }

    GRAPH_POSITIONS {
        uuid user_id PK
        uuid item_id PK
        double x
        double y
        timestamptz updated_at
    }

    RECENT_SEARCHES {
        uuid id PK
        uuid user_id FK
        text query
        timestamptz searched_at
    }

    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ COLLECTIONS : owns
    AUTH_USERS ||--o{ ITEMS : owns
    AUTH_USERS ||--o{ TAGS : owns
    AUTH_USERS ||--o{ ITEM_TAGS : assigns
    AUTH_USERS ||--o{ ITEM_LINKS : owns
    AUTH_USERS ||--o{ GRAPH_POSITIONS : saves
    AUTH_USERS ||--o{ RECENT_SEARCHES : saves

    COLLECTIONS o|--o{ COLLECTIONS : parent_of
    COLLECTIONS o|--o{ COLLECTIONS : deletion_group
    COLLECTIONS o|--o{ ITEMS : contains
    COLLECTIONS o|--o{ ITEMS : deletion_group

    ITEMS ||--o{ ITEM_TAGS : tagged_by
    TAGS ||--o{ ITEM_TAGS : applied_to
    ITEMS ||--o{ ITEM_LINKS : source_item
    ITEMS ||--o{ ITEM_LINKS : target_item
    ITEMS ||--o| GRAPH_POSITIONS : positioned_at
```

`AUTH_USERS` represents Supabase's managed `auth.users` table. `ITEM_TAGS` uses a composite primary key of `(item_id, tag_id)`, and `GRAPH_POSITIONS` uses `(user_id, item_id)`. Folder parent, collection assignment and deletion-group references are nullable. The `item_links` table stores a relationship between two items and prevents duplicate pairs regardless of direction.

To apply the setup with the Supabase CLI:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
npx supabase functions deploy feed --project-ref <project-ref>
npx supabase functions deploy delete-account --project-ref <project-ref>
```

The baseline migration creates tables, enums, RLS policies, profile synchronization, storage policies and the private `item-files` bucket. The two follow-up migrations add multi-file attachments and hidden items for databases created before those features existed.

The `feed` Edge Function is required for browser requests to RSS publishers that do not allow cross-origin requests. It requires an authenticated user and only fetches the hosts allowlisted in `supabase/functions/feed/index.ts`. Deploy it to the same Supabase project used by the web application's environment variables. Deploying the website to Render or another static host does not deploy Supabase functions.

Before applying migrations to an existing project, review the SQL and confirm that table names, bucket names and auth triggers do not conflict with current schema objects.

The web app and phone app share the following data concepts:

| Table | Purpose |
|---|---|
| `items` | Links, notes and file items |
| `collections` | Folders and nested folders |
| `tags` | User-owned tag names |
| `item_tags` | Many-to-many item/tag assignments |
| `item_links` | Relationships between items |
| `graph_positions` | Saved D3 graph positions |

The client reads and writes:

- item category and type
- title, source, URL and note
- link preview images
- file names, sizes and MIME types
- attachment arrays and signed storage paths
- folder, parent folder and folder colors
- soft-delete timestamps and deletion groups
- hidden timestamps
- created timestamps
- graph coordinates

Recommended safeguards:

- Enable Row Level Security on every user-owned table.
- Add policies that restrict every operation to `auth.uid() = user_id`.
- Add indexes on `user_id`, `item_id`, `tag_id`, `collection_id` and `deleted_at`.
- Use cascading foreign keys or explicit cleanup for dependent rows.
- Add server-side storage policies that separate each user's files.
- Run migrations through Supabase CLI or SQL migrations rather than manual edits.
- Add a database trigger to remove account data when the account is deleted.

The hidden-item feature expects an optional `items.hidden_at` column. The app detects a missing column and continues without hiding until the migration is applied.

## Storage

Uploaded files use user-scoped storage paths.

Typical paths are:

```text
{userId}/{itemId}/{attachmentId}/{fileName}
{userId}/{itemId}/thumbnails/{thumbnailName}
```

The storage bucket must allow:

- authenticated uploads
- authenticated reads
- authenticated updates or deletes
- optional signed URL generation

Limits implemented by the website:

- Maximum 10 files per item
- Maximum 50 MB per file
- Multiple file attachments and a separate optional thumbnail

## Application routes

### Public and authentication

| Route | Page |
|---|---|
| `/` | Landing page for signed-out visitors; Home for signed-in users |
| `/login` | Sign in |
| `/register` | Create account |
| `/forgot-password` | Request password reset |
| `/reset-password` | Set a new password |
| `/privacy` | Privacy policy |

### Signed-in application

| Route | Page |
|---|---|
| `/` | Home |
| `/items/new` | Create an item |
| `/items/:id` | View or edit an item |
| `/search` | Search and Discover |
| `/collections` | Folder overview |
| `/collections/:id` | Folder contents |
| `/relations` | Interactive relation graph |
| `/tags` | Tag management |
| `/hidden` | Hidden items |
| `/trash` | Recently Deleted |
| `/account` | Profile, appearance and account actions |
| `/help` | Help and support |
| `/about` | About and live archive statistics |

Unknown routes redirect to `/`.

## Scripts

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

### Development

```powershell
npm run dev
```

Starts Vite with hot module replacement.

### Lint

```powershell
npm run lint
```

Runs Oxlint across the application.

### Production build

```powershell
npm run build
```

Runs the TypeScript project build and then Vite. If Windows reports that the TypeScript executable is missing, see Troubleshooting below to reinstall its platform package.

### Preview

```powershell
npm run preview
```

Serves the generated `dist` output locally.

## Theme behavior

Theme preferences are stored in `localStorage` under:

```text
relic:theme
```

Supported values:

- `light`
- `dark`
- `system`

The initial theme is applied in [`index.html`](index.html) to prevent an initial flash. [`src/hooks/useThemeMode.ts`](src/hooks/useThemeMode.ts) applies later changes and synchronizes open components.

Theme controls appear on:

- landing pages
- login and registration flows
- password-reset flows
- the signed-in sidebar
- the Account page

## Client-side persistence

Besides the theme, the browser remembers local preferences such as:

- sidebar collapsed state
- sidebar folder visibility
- sort mode
- list or grid layout
- recent searches
- remembered account shortcuts
- recently loaded Discover articles

Browser preferences never replace the Supabase source of truth.

Discover also remembers recently seen feed article IDs locally so category feeds can favor articles the user has not already seen.

## Soft deletion behavior

Items and folders use soft deletion:

- Items receive `deleted_at` and remain in the database.
- A deleted folder receives `deleted_at` and can share `deleted_with` with its nested folders.
- Recently Deleted retains records for 30 days.
- Opening the app purges records older than the retention period.
- Permanently deleted item relationships, tags and files must be cleaned up server-side or through application operations.

The phone app and website must use compatible `deleted_at`, `deleted_with` and `hidden_at` semantics.

## External services

Search and Discover requests may go to:

- Google News RSS
- Google Trends
- RSS article feeds
- dev.to
- Hacker News
- Preview image hosts

The archive itself is not uploaded to these providers for article discovery. A Discover search sends its query terms to the relevant providers. For you derives a small set of interest terms from saved-item tags, titles and notes, then uses those terms to request related articles. RSS requests that cannot be made directly from the browser go through the authenticated, host-allowlisted Supabase `feed` function. Review provider policies and the privacy policy before production use.

## Deployment

Build the website:

```powershell
npm run build
```

Deploy the `dist` directory to a static host.

Configure SPA fallback rewriting so every application route returns `index.html`:

```text
/* -> /index.html
```

Examples:

- Netlify: add a `_redirects` file with `/* /index.html 200`
- Vercel: configure SPA framework rewrites
- Apache: add a fallback `RewriteRule`
- Nginx: add `try_files $uri $uri/ /index.html`

Set the Supabase environment variables in the deployment environment. Supabase redirect URLs must include the production domain and password-reset URL.

For HTTPS hosting, all public URLs, OAuth redirects and preview images should use compatible protocols.

Deploy the Supabase Edge Functions separately from the static website, using the same Supabase project as the production environment. In particular, Discover's RSS categories require the deployed `feed` function.

## Security

Before production use:

- Add RLS policies to all Supabase tables.
- Restrict storage access to the authenticated owner.
- Never commit a Supabase service-role key or private OAuth secret.
- Keep `.env.local` untracked.
- Configure allowed OAuth and redirect origins.
- Review account deletion for full orphan cleanup.
- Validate file MIME types and sizes server-side.
- Limit discovery provider abuse and external requests.
- Add CSP and security headers at the host level.
- Add rate limits around password reset and account operations.

The publishable Supabase key is safe to include in browser code only when RLS and storage policies are correctly enforced.

## Troubleshooting

### “Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local”

Create `.env.local` and restart Vite after changing environment variables.

### Authentication state does not update

Confirm:

- the Supabase project URL is correct
- PKCE is supported
- email confirmation settings match the app
- production redirect URLs are allowlisted
- the browser is not blocking third-party storage

### Items or folders do not load

Confirm that the expected tables and columns exist and that RLS policies allow the current user to select their rows.

### Hidden items do not work

The `items.hidden_at` column and appropriate RLS policies must be migrated into the database.

### File uploads fail

Check:

- storage bucket name and public/private configuration
- storage policies
- authenticated user identity
- file count and 50 MB limit
- CORS and network configuration

### Discover categories cannot load articles

The message “Couldn’t load articles” is shown when every source request for the selected feed fails. Check the browser's Network panel and confirm:

- The web app's `VITE_SUPABASE_URL` points to the intended Supabase project.
- The `feed` Edge Function is deployed to that project.
- The user is signed in, since the function requires an authenticated request.
- The requested publisher host and any redirect destination are allowed by `supabase/functions/feed/index.ts`.
- Direct provider requests, such as dev.to and Hacker News, are not blocked by the browser, network or an extension.

An empty but successful feed is reported separately as “No articles found.” Some RSS categories have a finite set of publisher-provided entries; automatic scrolling can only continue while sources provide more unique articles.

### TypeScript build fails

If the Windows TypeScript package is installed but its executable is missing, remove only that package folder and reinstall dependencies:

```powershell
Remove-Item -Recurse -Force node_modules\@typescript\typescript-win32-x64
npm install
node -p "require('./node_modules/typescript/package.json').version"
npm run build
```

This forces npm to extract a fresh copy of `@typescript/typescript-win32-x64`.

### Direct route returns 404 in deployment

Add the static-host SPA fallback described in Deployment.

## Testing status

The project currently has:

- a lint script
- a Vite production build
- no checked-in unit test suite
- no checked-in browser test suite
- no CI workflow

Recommended test coverage:

- authentication guards and redirects
- login, registration and password reset
- item duplicate detection
- item CRUD and file uploads
- folder creation and nested deletion
- restore and permanent deletion
- hidden item behavior
- tag updates
- search and sorting
- relation creation and graph positions
- theme persistence
- mobile navigation
- Supabase RLS policies

## Support

Support email:

```text
relicapplication3@gmail.com
```

## Privacy

See the in-app policy at [`src/pages/Privacy.tsx`](src/pages/Privacy.tsx). The website policy should be reviewed and kept accurate for every new integration or backend provider.

## License

No license is currently specified. Add a license file before distributing, publishing or accepting external contributions.

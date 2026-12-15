# Relic

Relic is a private, searchable personal archive for links, notes, photos, videos and documents. It combines an account-synced web application with folders, tags, relations, file uploads, trash recovery, discovery feeds and light/dark/system themes.

The website is built for people who want bookmarks, ideas and documents in one place without maintenance-heavy infrastructure.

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

- Save links with a normalized URL, source, preview image and extracted link metadata.
- Write and edit text notes.
- Upload up to 10 files to one item.
- Support files up to 50 MB each.
- Detect likely duplicate links and files before saving.
- View file types as cards, galleries or document previews.
- Open or download uploaded files through signed Supabase storage URLs.
- Copy item links and preview thumbnails.

### Organization

- Create top-level folders and nested folders.
- Give folders a custom color.
- Assign one folder to an item.
- Add or remove tags.
- Rename and delete tags across the archive.
- Hide items from Home and folders without deleting them.
- Browse hidden items on the dedicated Hidden page.

### Search and discovery

- Search titles, notes, URLs, sources, tags and folder names.
- Filter by links, notes, files, images or videos.
- Keep recent searches in the browser.
- Browse popular tags.
- Discover articles from Google News, RSS sources, dev.to and Hacker News.
- Generate Discover suggestions from archive interests.
- Save or remove discovered articles from the Search page.

### Relations

- Relate one item to multiple items.
- Explore two-way item relationships in an interactive D3 graph.
- Search and highlight graph nodes.
- Filter graph nodes by item category.
- Drag nodes and persist graph positions.
- Reset graph arrangements.
- Find items that have not been connected yet.

### Trash and account

- Move items and folders to Recently Deleted.
- Keep deleted items and folders for 30 days.
- Restore or permanently delete individual items.
- Restore or permanently delete complete folder groups.
- Automatically purge expired items and folders.
- Sign in by email/password or Google.
- Request password reset emails.
- Change or remove passwords.
- Sign out locally without signing out the phone app.
- Delete an account and its associated data.
- Select light, dark or system appearance.

### Public pages

- Landing page with product, feature and phone-app information.
- Help and support center with searchable FAQ sections.
- About page with live archive statistics.
- Privacy policy with clear data-handling language.
- Account, login, registration and password-reset pages.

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

## Project structure

```text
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
- A public Supabase storage bucket for uploaded files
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

To apply the setup with the Supabase CLI:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
npx supabase functions deploy feed --project-ref <project-ref>
npx supabase functions deploy delete-account --project-ref <project-ref>
```

The baseline migration creates tables, enums, RLS policies, profile synchronization, storage policies and the private `item-files` bucket. The two follow-up migrations add multi-file attachments and hidden items for databases created before those features existed.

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

The items themselves are not sent during article discovery, but the browser sends requested search terms to the relevant discovery services. Production deployments should review provider policies and add server-side proxying or caching where appropriate.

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

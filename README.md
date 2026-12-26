# pms-frontend

Frontend for the personal management system (`pms-backend`). It has these parts in one
Next.js app:

- **Home** (`/`): what the site is for, a course search, and the way into the first
  lesson. The public site is in Bangla; the admin panel is in English.
- **Public blog** (`/blog`, `/blog/[slug]`): server-rendered, so posts can be
  found by Google, and every post gets an Open Graph share image.
- **Free courses** (`/courses`, `/courses/[slug]`, `/courses/[slug]/[lessonSlug]`):
  server-rendered text lessons with an optional YouTube video, a course outline
  (a drawer on phones) and previous / next links. No account is needed to read.
- **Student accounts** (`/login`, `/signup`): with Google, or with name, email and
  password. A new account and a forgotten password (`/forgot-password`) are confirmed
  with a code from a mail. Signed in, readers can mark lessons as completed and go on
  where they stopped. `/privacy` says what is stored.
- **Admin panel** (`/admin`): only the owner can use it. You can write, edit, publish
  and delete posts in Markdown, and track personal expenses (`/admin/expenses`): a monthly
  dashboard, expenses with several items, recurring payments, budgets per category,
  and the categories and products they use. Money is shown in taka and sent to the
  backend in poisha.
- **Course editing** (`/admin/courses`): publish, unpublish, move or trash several lessons
  at once, and preview a course or lesson with its drafts or as visitors see it now.
  Deleted courses, sections and lessons wait in the trash (`/admin/courses/trash`) with
  their student progress until you restore them or delete them forever.

Every page is mobile responsive.

## Stack

| Part        | Tools                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------ |
| Framework   | Next.js 16 (App Router, Cache Components), React 19, TypeScript, pnpm                      |
| Public site | Tailwind CSS 4 + typography, react-markdown, remark-gfm, rehype-sanitize, rehype-highlight |
| Admin panel | antd 6, TanStack React Query, zustand, axios, @uiw/react-md-editor                         |
| Tests       | Vitest, Testing Library, jsdom, axios-mock-adapter                                         |

## Run locally

Prerequisites: Node 22+, pnpm 10. `pms-backend` must be running on port 5600, and its
`CORS_ORIGINS` must include `http://localhost:5173` (it does by default).

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:5173 for the blog and http://localhost:5173/admin for the admin
panel.

## Environment variables

| Name                          | Used by                                                    | Example                        |
| ----------------------------- | ---------------------------------------------------------- | ------------------------------ |
| `NEXT_PUBLIC_BACKEND_API_URL` | browser (admin, students)                                  | `http://localhost:5600/api/v1` |
| `BACKEND_API_URL`             | Next server (public pages); falls back to the one above    | `http://localhost:5600/api/v1` |
| `NEXT_PUBLIC_SITE_URL`        | canonical, Open Graph and sitemap URLs                     | `http://localhost:5173`        |
| `NEXT_PUBLIC_SITE_NAME`       | titles, header, share images                               | `Shiam Chowdhury`              |
| `NEXT_PUBLIC_CONTACT_EMAIL`   | contact on `/privacy`; empty: "ask the owner of this site" | (empty)                        |

`NEXT_PUBLIC_*` values are baked in at build time, so rebuild after you change them.

## Scripts

| Script                      | What it does                                                                 |
| --------------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`                  | Dev server on port 5173                                                      |
| `pnpm build` / `pnpm start` | Production build / server on port 5173. The build does not need the backend. |
| `pnpm test`                 | Unit and component tests                                                     |
| `pnpm lint` / `pnpm format` | ESLint / Prettier                                                            |

## Folder map

```
src/
  app/
    (public)/          public blog, course, sign-in and privacy pages
    (reader)/          the lesson page
    admin/             admin panel; (panel)/ holds the pages behind the sidebar,
                       (preview)/ the course and lesson previews
    opengraph-image.tsx, sitemap.ts, robots.ts
  components/
    public/            SiteFrame (look and language), header, footer, account menu,
                       post list, pagination, home/, auth/ (sign-in, signup, codes),
                       courses/ (cards, covers, outline, video, progress,
                       lesson actions)
    admin/             shell, login form, blog list, blog editor, expenses/ (dashboard,
                       expense form, recurring, budget, categories and products)
  lib/
    env.ts             all environment config
    public-api.ts      cached server-side fetches for the public site
    public-courses.ts  the same for courses and lessons
    course-nav.ts      course and lesson links, previous / next, where to resume
    bangla.ts          numbers and dates in Bangla
    site-fonts.ts      fonts of the public site
    student/           student requests, the shared signed-in state and progress,
                       sign-in links
    markdown/          safe Markdown renderer and description helper
    admin/             axios client, auth store, guard helpers, blog API,
                       expense API, taka and month helpers (Asia/Dhaka)
  proxy.ts             redirects to login when there are no auth cookies
```

## Security model

- **The backend is the real gate.** Every `/api/v1/admin/*` route checks the JWT. The
  frontend never decides who is allowed.
- `src/proxy.ts` only checks whether an auth cookie _exists_, and redirects to login if
  not. This is for UX, not security.
- Tokens stay in the backend's `httpOnly` cookies and never reach JavaScript or
  `localStorage`. When parallel requests get a 401, they share one refresh call, because
  the backend rotates the refresh token.
- Post and lesson content is Markdown rendered with raw HTML disabled and `rehype-sanitize`. The
  admin preview uses the same renderer.
- Students have their own session, an `httpOnly` cookie that no admin route accepts.
  Their name and progress load in the browser after the page, so cached pages are the
  same for everyone.
- Security headers on every response: CSP, `X-Frame-Options: DENY`, `nosniff`, a strict
  referrer policy and a permissions policy. The only frames allowed are
  `youtube-nocookie.com` videos.
- Admin pages send `noindex`, and `robots.txt` disallows `/admin`. Admin code is never
  loaded on public pages. The sign-in pages send `noindex` too, but are not in
  `robots.txt`, or crawlers would never see it.
- Login redirects only go back to `/admin/...` paths, and student sign-in only to public
  paths of this site, so they can't be used as open redirects.

## Caching

Public data is cached with `'use cache'` + `cacheLife('minutes')`. After every save, publish,
unpublish or delete of a post, course or lesson, the admin panel calls `POST /admin/revalidate`.
That drops the cached pages, so the next visitor waits for a new one and never gets the old one. It
needs the admin's access token.

- Someone already browsing the site may keep a page they loaded for up to five minutes, also
  after it is unpublished.
- The refresh reaches only the Next.js process that was called. Running more than one needs a
  shared cache handler.
- If the refresh fails, the change is still saved and the admin panel says so. The site then
  catches up by itself: a page older than a minute is made again after the next visit, and one
  older than an hour is no longer used.

A failed backend call is cached for only a few seconds.

## Deployment plan (not done yet)

The plan is GitHub Actions CI/CD to an AWS EC2 instance:

- `shiamchowdhury.com` serves the public blog.
- `admin.shiamchowdhury.com` serves the admin panel.
- The backend runs on a subdomain such as `api.shiamchowdhury.com`, with
  `MAIN_DOMAIN=shiamchowdhury.com` so its cookies are shared across subdomains.

All three are on the same site, so `sameSite: strict` cookies work. The admin routes all
live under `/admin`, so host-based routing can be added to `src/proxy.ts` later: serve
`/admin` on `admin.` and return 404 for `/admin` on the public host. Remember to add the
production frontend origins to the backend's `CORS_ORIGINS` and to set the env variables
above.

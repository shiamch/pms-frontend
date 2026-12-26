# Academy Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the public site the Academy look, in Bangla, without changing the backend.

**Architecture:** A shared `SiteFrame` carries the fonts, language and colours and drops the fixed page width, so pages can have full-width headers. Existing components are restyled in place; the admin preview keeps sharing them. Two pure helpers decide the next lesson and the cover drawing; one client component replaces the complete button and the pager.

**Tech Stack:** Next.js 16.4 (Cache Components), React 19, Tailwind 4, zustand, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-27-academy-site-design.md`

Branch: `feat/academy-site`, from a freshly fetched `origin/main`. Committing waits for the owner.

## Global Constraints

- Arrow functions, `const` over `let`, never `var`, early returns, JSDoc on exported functions.
- Public interface text is Bangla with technical words in English; the admin panel stays English.
- `formatDate` and the look of the admin panel do not change.
- Nothing is read from cookies or `searchParams` outside `Suspense`; `instant = false` stays where it is.
- Reading never needs an account. No invented numbers or progress.
- Every page works at 390 px without sideways scrolling. Targets are at least 44 px high.
- Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API.
- Checks: `pnpm lint && pnpm test && npx tsc --noEmit`, then `pnpm build`.

## Review Focus

1. **A signed-out reader presses the main button under a lesson:** the next lesson opens, never sign-in (Task 5).
2. **Saving the completion fails:** the reader stays on the lesson and sees why (Task 5).
3. **The reader leaves while the completion is being saved:** they are not pulled to the next lesson (Task 5).
4. **A completed lesson was unpublished, or a new one was added in the middle:** the start button names the first published lesson not completed (Task 4).
5. **The backend is down:** home and posts still render, with a message or without the course card (Tasks 3 and 6).

---

### Task 1: Frame, fonts, colours and language

**Files:**

- Create: `src/lib/site-fonts.ts`, `src/lib/bangla.ts`, `src/lib/bangla.test.ts`, `src/components/public/SiteFrame.tsx`, `src/components/public/Container.tsx`
- Modify: `src/app/globals.css`, both `layout.tsx` in `(public)` and `(reader)`, `SiteHeader.tsx`, `SiteFooter.tsx`, `AccountMenu.tsx`, `LoadError.tsx`, `preview/PreviewFrame.tsx`, `preview/preview.css`
- Test: `AccountMenu.test.tsx`, `preview.test.tsx`

**Interfaces (produced):**

- `bnNumber(value: number): string`, `bnDate(iso: string): string`
- `siteFontClass: string`
- `<SiteFrame>{children}</SiteFrame>`: `lang="bn"`, class `site`, a full-height column
- `<Container size?: 'wide' | 'reading' className?>`: 1200 px or 720 px, 24 px sides
- Tailwind colours `brand`, `brand-dark`, `brand-soft`, `tint`, `ink`, `muted`, `line`

- [ ] Test, see it fail: `bnNumber(57)` is `'৫৭'`; `bnDate('2026-12-20T20:00:00Z')` is `'২০ ডিসেম্বর, ২০২৬'` (UTC).
- [ ] Implement both with `Intl` and the `bn` locale. Test passes.
- [ ] `site-fonts.ts`: `Inter` (`latin`), `Hind_Siliguri` (400, 500, 600, 700; `bengali`), `JetBrains_Mono` (`latin`), as CSS variables. `.site` in `globals.css` uses them, Inter first. Rules for `.prose` go under `.site .prose`, so the admin editors' preview keeps its look: ink code blocks, tinted table heads, tinted inline code without the typography plugin's backticks.
- [ ] Layouts become `StudentProvider > SiteFrame > SiteHeader, <main>, SiteFooter`; `<main>` loses its width and padding. Wrap every page that relied on it in `Container` now: home, `/courses`, course, lesson, `/blog`, post, `/login`, `/privacy`, the three `not-found.tsx`, and every `LoadError` return.
- [ ] Header: "কোর্স" to `/courses`, "ব্লগ" to `/blog`, "Sign in" as a bordered button; the placeholder in `AccountMenu` takes the button's size so the header does not jump. Menu: "Log out" stays; its error becomes "Log out হয়নি। আবার চেষ্টা করুন।"
- [ ] Preview uses `SiteFrame` around the header and page, not around its own English bar; `preview.css` takes the site fonts.
- [ ] Update the tests for changed words; run the checks.

### Task 2: Covers, cards and search

**Files:**

- Create: `src/lib/cover-art.ts`, `src/lib/cover-art.test.ts`, `src/components/public/courses/CourseCover.tsx`
- Modify: `CourseCard.tsx`, `SearchForm.tsx`, `Pagination.tsx`, `(public)/courses/page.tsx`
- Test: `src/components/public/SearchForm.test.tsx`

**Interfaces (produced):**

- `coverArt(title: string): 'js' | 'html' | 'react' | 'ts' | 'node' | 'git' | 'book'`
- `<CourseCover title coverImageUrl className? />`, decorative (`alt=""` / `aria-hidden`)
- `<SearchForm action: '/courses' | '/blog' label: string placeholder: string q?: string />`, still a plain GET form
- `courseStats(course: CourseSummary): string`, for example `'৮টি lesson · ৫৭ মিনিট'`, or `'Lesson শিগগির আসছে'`

- [ ] Tests, see them fail: "JavaScript Basics" is `js`; "TypeScript" is `ts`; "Node.js দিয়ে API" is `node`; "HTML ও CSS" is `html`; "GitHub" is `git`; "Digital design" is **not** `git`; "রান্না শেখা" is `book`. The form sends `q` to its `action`.
- [ ] Implement with whole-word matches in that order. Colours: js `#FFE27A`, html `#FFC9B5`, react `#BFE3FF`, ts `#C9D3FF`, node `#C3EBCF`, git `#E3D3F7`, book `#EEF3FC`.
- [ ] `/courses`: tinted header with the search field; read `q` as `/blog` does; grid of cards; `Pagination` gets `q`. Pagination words: "নতুনগুলো", "পুরোনোগুলো", "পাতা ১ / ২".
- [ ] Run the checks.

### Task 3: Home page

**Files:**

- Create: `src/components/public/home/{HomeHero,HomeCourses,FeaturedCourse,SignInBand}.tsx`, `src/components/public/home/home.test.tsx`
- Modify: `(public)/page.tsx`, `src/app/layout.tsx` (site description)

**Interfaces:**

- Consumes: `CourseCard`, `CourseCover`, `SearchForm`, `Container`, `listPublishedCourses`, `getPublishedCourse`
- `<HomeCourses result: Paginated<CourseSummary> | null featured: CourseDetail | null />`: no data loading inside, so it can be tested

- [ ] Tests, see them fail: one course with `featured` shows its lessons as links and "প্রথম lesson শুরু করুন"; one course without `featured` shows a normal card; seven courses show 6 cards and a link to `/courses`; `null` shows the load error; an empty list shows "এখনো কোনো course নেই।"; `SignInBand` renders nothing for a signed-in student and links to `/login` for others.
- [ ] Build it. The page loads the list, and the single course only when `total` is 1, inside `Suspense`.
- [ ] Run the checks.

### Task 4: Course page and start button

**Files:**

- Create: `src/components/public/courses/StartButton.tsx`, `StartButton.test.tsx`, `CourseSections.tsx`
- Modify: `src/lib/course-nav.ts` + test, `CourseView.tsx`, `CourseProgress.tsx`, `(public)/courses/[slug]/page.tsx`, `CoursePreview.tsx`

**Interfaces (produced):**

- `resumeAt(lessons: OutlineLesson[], completed: Set<number>): { lesson: OutlineLesson; state: 'start' | 'resume' | 'again' } | null`
- `<StartButton courseSlug lessons: { lesson: OutlineLesson; href: string }[] showProgress />`: links are passed as strings, because functions cannot go to a client component

- [ ] Tests, see them fail: nothing completed gives the first and `start`; 1 and 3 of 4 completed gives the second and `resume`; all completed gives the first and `again`; ids of lessons that are not in the list are ignored; no lessons gives `null`. The button shows "প্রথম lesson শুরু করুন" until progress is known, and always with `showProgress` off.
- [ ] Implement. `CourseSections` replaces `CourseOutlineNav` on this page only: numbered rows, a check for completed lessons, "video ·" when `hasVideo`, minutes in Bangla.
- [ ] `CourseView`: tinted header, then lessons and description side by side from 1024 px. Progress text: "৮টির মধ্যে ১টি শেষ".
- [ ] `FeaturedCourse` from Task 3 uses `StartButton`. Run the checks.

### Task 5: Lesson page

**Files:**

- Create: `src/components/public/courses/LessonActions.tsx`, `LessonNext.tsx`
- Modify: `LessonView.tsx`, `CourseOutlineNav.tsx`, `OutlineDrawer.tsx`, the lesson `page.tsx`, `LessonPreview.tsx`
- Delete: `CompleteButton.tsx`, `LessonPager.tsx`
- Test: rename `CompleteButton.test.tsx` to `LessonActions.test.tsx`; `OutlineDrawer.test.tsx`, `CourseOutlineNav.test.tsx`, `preview.test.tsx`

**Interfaces (produced):**

- `<LessonNext previous next courseHref />` with `{ title, href } | null`: links only; what a signed-out visitor and the preview get
- `<LessonActions courseSlug lessonSlug lessonId previous next courseHref />`: client; the table in the spec

- [ ] Carry over every case of the old test: loading, failed save, session ended, late answers, hidden page. Add, and see fail:
    - signed out: "পরের lesson" is a link to the next lesson, and a sign-in link returns to this lesson;
    - signed in: the button saves, then `router.push` gets the next lesson, once;
    - save fails: no navigation, `role="alert"` says "জমা হয়নি। আবার চেষ্টা করুন।";
    - the page is hidden before the save ends: no navigation;
    - last lesson: "শেষ করুন" saves and stays;
    - completed: "বাতিল করুন" removes the mark and stays.
- [ ] Implement, keeping the store and the `inView` rule of `CompleteButton`.
- [ ] Restyle the outline (current lesson `brand-soft` / `brand-dark`) and show progress above it. The drawer button becomes a full-width bar with the course title and "২ / ৮"; "বন্ধ করুন" closes it.
- [ ] Preview renders `LessonNext`; its test for a disabled button becomes one for links that stay inside the preview.
- [ ] Run the checks.

### Task 6: Blog, sign-in and remaining pages

**Files:**

- Create: `src/components/public/courses/CourseTeaser.tsx`
- Modify: `(public)/blog/page.tsx`, `(public)/blog/[slug]/page.tsx`, `PostCard.tsx`, `(public)/login/page.tsx`, `SignInPanel.tsx`, `GoogleButton.tsx`, `(public)/privacy/page.tsx`, the three `not-found.tsx`
- Test: `src/components/public/SignInPanel.test.tsx`

- [ ] Tests, see them fail: the panel shows the Google link with `returnTo`, a link to read on without an account, the given error as `role="alert"`, and for a signed-in student the name and "চালিয়ে যান".
- [ ] Blog list with dates on the left from 768 px, and a post in a 720 px column. `CourseTeaser` takes the newest course from `listPublishedCourses({})` and renders nothing for `null` or an empty list. Its `courses` tag also refreshes posts when a course changes.
- [ ] Sign-in card, Google only; `2026-12-27-student-email-login.md` adds the email form and signup. Messages: "Sign in হয়নি। আবার চেষ্টা করুন।" and "এখন sign in করা যাচ্ছে না।"
- [ ] Translate privacy without changing its meaning, and the "not found" pages. The owner reads the privacy text before release.
- [ ] Run the checks.

### Task 7: Check the whole site

- [ ] Search the public files for leftover English interface text and `neutral-900` buttons.
- [ ] README: language, fonts, `SiteFrame`, the changed lesson button.
- [ ] `pnpm build`, then the production server with a scratch backend and database on free ports; leave the owner's servers alone. With one course, seven courses, no courses, and the backend stopped.
- [ ] In a browser at 390, 768 and 1280 px: every page, no sideways scrolling, keyboard through header, drawer and lesson buttons, sign-in states with a test student, and refresh after a save in the admin panel.
- [ ] Compare each page with its mock-up, the admin preview with the live page, and the admin panel with how it looked before.
- [ ] One independent review of the whole branch; fix what is real; run all checks again.

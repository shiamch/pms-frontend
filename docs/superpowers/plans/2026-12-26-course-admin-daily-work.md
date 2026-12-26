# Course Admin Daily Work Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bulk lesson actions, preview, immediate refresh of public pages, and a trash with restore.

**Architecture:** The trash is a nullable `deletedAt` on courses, sections and lessons; every row of one action shares the same value. Bulk status changes and trashing run in one transaction under the course lock. The admin API client asks a Next Route Handler to expire the public cache tag after each change. Preview pages reuse the public components with admin data.

**Tech Stack:** Express 5, TypeORM 1.0, PostgreSQL, Jest; Next.js 16.4, React 19, antd 6, React Query, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-26-course-admin-daily-work-design.md`

`BE/` is `../pms-backend`, `FE/` is this repository. Branch in both: `feat/course-daily-work`. Execution: native, in one session. Committing waits for the owner.

## Global Constraints

- Arrow functions, `const` over `let`, never `var`, early returns, JSDoc on exported functions. Interface text is English.
- Trashed content never appears in public pages, counts, the sitemap, the outline or progress, and cannot be edited or completed.
- Moving to trash, restoring and reordering never change `updatedAt`.
- Nothing is deleted forever except through `DELETE /admin/trash/:type/:id`.
- Slugs of trashed items stay reserved.
- Only a logged-in admin can expire the cache; allowed tags are `courses` and `posts`.
- Migrations only; never `synchronize` outside tests.
- Checks. BE: `pnpm lint:check && pnpm format:check && pnpm build && pnpm test`. FE: `pnpm lint && pnpm test && npx tsc --noEmit`.

## Review Focus

1. **New course with the title of a trashed one:** gets `-2`, not a 500 (Task 2).
2. **Old editor tab saves a lesson whose course is in the trash:** 404, nothing written (Task 2).
3. **Lesson trashed, then its section trashed and restored:** the lesson stays in the trash (Task 2).
4. **Refresh fails after a good save:** the save is reported as saved, with a warning (Task 1).
5. **Selected lessons that disappear after a refetch:** they leave the selection, so the next bulk action does not fail (Task 4).

---

### Task 1: Refresh public pages after a save

**Files:** Create `FE/src/app/admin/revalidate/route.ts`, `FE/src/lib/admin/refresh-site.ts`, `FE/src/components/admin/SiteRefreshNotice.tsx`, tests beside the first two. Modify `FE/src/lib/admin/{courses-api,blogs-api}.ts`, `FE/src/components/admin/AdminShell.tsx`, `FE/README.md`.

**Produces:** `POST(request: Request): Promise<Response>`; `type SiteTag = 'courses' | 'posts'`; `refreshSite(tag: SiteTag): Promise<void>` (never rejects); `thenRefresh<T>(tag: SiteTag, change: Promise<T>): Promise<T>`; `useRefreshFailures` (zustand, `{ count: number }`).

- [ ] Route tests: no cookie gives 401 and `revalidateTag` is not called; backend 401 gives 401; tag `users` gives 400; a valid call gives 204 and `revalidateTag('courses', { expire: 0 })`; backend unreachable gives 503.
- [ ] Client tests: a resolved change posts the tag once and returns its value; a rejected change posts nothing and rejects; a failed post still resolves and raises `count` by 1.
- [ ] Run them, see them fail, implement, see them pass. The handler forwards only `accessToken` to `GET {backendApiUrl}/auth/self`, 5 s timeout. The client uses `redirect: 'error'` and a 5 s timeout.
- [ ] Wrap every write in both API files. `SiteRefreshNotice` in the shell warns "Saved, but the site may take up to an hour to show it."
- [ ] Rewrite "Caching" in the README, with both limits from the spec. Run the FE checks.

### Task 2: Trash in the backend

**Files:** Create `BE/src/modules/courses/trash.{service,controller,validators}.ts`, migration `AddCourseTrash`, `BE/tests/courses/trash.spec.ts`. Modify the three course entities, `course.service.ts`, `lesson.service.ts`, `outline.service.ts`, their controllers, `course.routes.ts`, `routes/admin.ts`, existing tests that check deletion, `BE/README.md`.

**Produces:**

```ts
type TrashType = 'course' | 'section' | 'lesson'
interface TrashItem {
    type: TrashType; id: number; title: string
    courseId: number; courseTitle: string
    willBePublic: boolean; deletedAt: Date
}
class TrashService {
    trashCourse(id: number): Promise<boolean>
    trashSection(id: number): Promise<boolean>
    trashLesson(id: number): Promise<boolean>
    list(query: PaginationQuery): Promise<Paginated<TrashItem>>
    restore(type: TrashType, id: number): Promise<boolean>
    deleteForever(type: TrashType, id: number): Promise<boolean>
}
stampTrash(manager, entity, where, at: Date): Promise<number> // live rows only
```

- [ ] Tests: 401 for visitors; a trashed course, section and lesson are gone from public list, detail, lesson, admin list, detail, counts and progress, and give 404 on edit; completing a trashed lesson is 404; progress returns after a restore; `updatedAt` is unchanged by both; the Review Focus cases; one list row per action; restoring under a trashed parent is 409 "Restore the course first" / "Restore the section first"; restored sections and lessons go last; delete forever on a live item is 404 and on a trashed one removes its rows; restoring twice is 404.
- [ ] See them fail, implement, see them pass. Slug checks use `withDeleted: true`. `LessonService.create` and `update` stop with 404 when `lockCourse` returns null, and `create` reads the section again after the lock.
- [ ] Generate the migration. On a scratch database: migrate to the previous version, insert a course, run, revert, run again.
- [ ] Update the README and run the BE checks.

### Task 3: Trash in the admin panel

**Files:** Create `FE/src/lib/admin/trash-api.ts`, `FE/src/components/admin/courses/{TrashList.tsx,use-trashed-message.tsx,TrashList.test.tsx}`, `FE/src/app/admin/(panel)/courses/trash/page.tsx`. Modify `CoursesList.tsx`, `CourseForm.tsx`, `CourseOutline.tsx` and their tests, `src/types/course.ts`, `src/content/admin.json` if page headers live there.

**Produces:** `listTrash(params)`, `restoreTrash(type, id)`, `deleteForever(type, id)`; `useTrashedMessage(): (text: string, items: { type: TrashType; id: number }[]) => void`, which shows the text with an Undo button for 8 seconds.

- [ ] Tests: the list shows type, title and course; Restore asks first only if `willBePublic`; Delete forever asks and names student progress; a 409 message is shown; Undo restores and refetches.
- [ ] See them fail, implement, see them pass. Confirmations now read "Move … to trash?" and no longer say that progress is deleted. Run the FE checks.

### Task 4: Bulk actions

**Files:** Create `BE/src/modules/courses/lesson-bulk.{service,controller,validators}.ts`, `BE/tests/courses/lesson-bulk.spec.ts`, `FE/src/components/admin/courses/BulkBar.tsx`. Modify `course.routes.ts`, `lesson.service.ts` (export the publish rule), `FE/.../CourseOutline.tsx`, `outline-moves.ts`, `courses-api.ts` and tests.

**Produces:** `POST /admin/courses/:id/lessons/bulk`; `bulkLessons(courseId, { action: 'publish' | 'unpublish' | 'trash', lessonIds }): Promise<CourseDetail>`; `moveLessonsToSection(sections, lessonIds: number[], sectionId): OutlineSection[]`.

- [ ] BE tests: each action; first publish sets `publishedAt` and a later one keeps it; a lesson already in the wanted status keeps `updatedAt`; one blank lesson gives 400 containing its title and changes nothing; a foreign, trashed or unknown id gives 409 and changes nothing; an empty list or unknown action gives 400; repeated ids count once.
- [ ] FE tests: select all in a section; the bar's count; publish sends the ids and clears the selection; a failure keeps it; moving keeps the lessons' order; the row's own Publish button; the draft-course note; Review Focus 5.
- [ ] See them fail, implement, see them pass. Run both sets of checks.

### Task 5: Preview and "View live"

**Files:** Create `FE/src/components/public/courses/{CourseView,LessonView}.tsx` (moved out of the two public pages), `FE/src/components/admin/courses/preview/{CoursePreview,LessonPreview,PreviewFrame}.tsx` and a test, `FE/src/components/admin/courses/ViewLinks.tsx`, `FE/src/app/admin/(preview)/{layout,courses/[id]/preview/page,courses/[id]/preview/[lessonId]/page}.tsx`. Modify `course-nav.ts`, `CourseOutlineNav.tsx`, `LessonPager.tsx`, `SiteHeader.tsx`, both public pages, both forms.

**Produces:** `interface CourseLinks { course: string; lesson: (lesson: OutlineLesson) => string }`; `publicLinks(courseSlug): CourseLinks`; `asVisitor(course): CourseDetail`, which keeps only published lessons and the sections that still have some.

- [ ] Tests: outline and pager links stay in the preview and keep `?view=visitor`; drafts are shown by default and hidden as a visitor; a draft lesson as a visitor says "Visitors can't see this yet"; the Complete button is disabled; no student request is made; "View live" appears only when public; unsaved text shows "Preview shows the last saved version."
- [ ] See them fail, implement, see them pass. Preview and View live open a new tab, so typed text stays. Run the FE checks.

### Task 6: Check the whole in a production build

- [ ] Back up the local development database, run the migration on it.
- [ ] `next build` and `next start` on a free port. Publish, edit and unpublish a lesson and load its public page straight after each. Trash and restore a course.
- [ ] Look at the outline, trash and preview at 1280 and 390 px.
- [ ] One fresh reviewer reads the whole diff. Fix what is real, run all checks again.

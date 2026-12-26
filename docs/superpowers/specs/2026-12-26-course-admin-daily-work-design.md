# Easier daily course work in the admin panel: design

Status: draft, waiting for the owner's approval. Covers `pms-backend` and `pms-frontend`.

Items marked **(call)** were decided by the author of this document, not by the owner.

## Intent

Make the owner's everyday course work faster and safer. The owner chose four things:
bulk publish, preview, quick refresh of the public pages, and a trash. Roles for a
second admin come later, in a design of their own.

## Goals

- Publish, unpublish, move or trash many lessons at once, without opening each one.
- See a draft course or lesson the way a student will see it.
- A saved change is on the public site at the next visit, and an unpublished page is gone.
- Deleting is no longer final. Restoring brings back the lessons and student progress.

## Non-goals

- Roles, second admin, activity log.
- Drag and drop **(call)**. The up / down buttons stay, and moving many lessons is a
  bulk action. It needs a new library and care for phones and keyboards.
- Trash for blog posts, revision history, duplicate, image upload.
- Previewing text that is not saved yet **(call)**. The editor already shows it beside
  the text.

## How things work today

- A lesson is published only from its own form. The outline shows its status as a tag.
- `DELETE` removes the row. The database then deletes its sections, lessons and
  `lesson_completions` too.
- Public data is tagged `courses` or `posts`, but nothing clears the tags. A change can
  take up to an hour to show after a quiet spell.
- The public lesson page is made of components that take plain data. Only their links
  are fixed to `/courses/...`.

## 1. Bulk actions in the outline

**Approaches.** (a) _One bulk endpoint, chosen:_ one transaction, so all lessons change
or none do. (b) The browser calls the lesson endpoint once per lesson: no backend work,
but it can stop halfway.

`POST /admin/courses/:id/lessons/bulk` with
`{ action: 'publish' | 'unpublish' | 'trash', lessonIds: number[] }` returns the course
with its outline.

- It locks the course, like other outline changes.
- An id that is not a live lesson of the course: 409, nothing changes.
- Publishing a lesson with no text and no video: 400 naming those lessons, nothing changes.
- A lesson that already has the wanted status is left alone, so its updated date stays.
- `publishedAt` is set on the first publish, as today.

In the outline each lesson gets a checkbox and each section a "select all". When
something is selected, a bar shows the count and Publish, Unpublish, Move to section and
Move to trash. Each row also gets its own Publish / Unpublish button. Moving uses the
existing outline endpoint, so it needs no backend work. After a failure the selection stays.

If lessons are published while their course is a draft, the page says they are not public
until the course is published.

## 2. Preview and "View live"

**Approaches.** (a) _A preview inside the admin panel, chosen:_ uses the owner's login and
the existing admin endpoints; no draft ever passes through a public route. (b) Next's
Draft Mode on the public URL: the exact page, but public endpoints would have to serve
drafts and the public pages a second path. (c) A secret share link: useful for showing
others, not needed now.

- `/admin/courses/[id]/preview` and `/admin/courses/[id]/preview/[lessonId]`, without the
  admin menu, using the same components, header and widths as the public pages.
- A bar at the top says "Preview", offers "Back to editing", and has a switch:
  **With drafts** (default) or **As visitors see it now**.
- Outline and previous / next links stay inside the preview. The public components get
  a link builder passed in, with today's links as the default.
- The Complete button is shown but disabled, and the header has no account menu, because
  both load student data.
- "Preview" is on the course and lesson forms. With unsaved text it says that the
  preview shows the last saved version.
- "View live" opens the public page in a new tab. It shows only if the course (and, for a
  lesson, the lesson too) is published.
- Visitors who are not logged in go to the admin login, as on other admin pages.

## 3. Refresh the public pages after a save

**Approaches.** (a) _The admin panel asks Next to refresh after each successful save,
chosen:_ no new secret or setting. If the tab closes in between, the change appears as
slowly as it does today. (b) The backend calls Next: works without the browser, but needs
a shared secret and handling for when Next is down. Better if something other than the
admin panel ever changes content. (c) A shorter cache time: more load on the backend and
still a delay.

- `POST /admin/revalidate` is a Route Handler with `{ tag: 'courses' | 'posts' }`. It calls
  `revalidateTag(tag, { expire: 0 })`, so the next visitor waits for the new page and
  never gets the old one.
- A Route Handler, not a Server Action **(call)**: a Server Action can re-render the open
  admin page, which may hold unsaved text.
- It passes the `accessToken` cookie to the backend's `/auth/self` and answers 401 unless
  that succeeds, so visitors cannot keep emptying the cache. Other tags get 400.
- Called after every create, update, outline change, bulk action, trash and restore of
  courses and lessons, and after blog saves too **(call)**, since they have the same delay.
- If it fails, the save still counts. A message says the site may take up to an hour to show it.
- Limits, to be written in the README: someone already browsing may keep a loaded page
  for up to five minutes, and with more than one Next process only the one called is refreshed.

## 4. Trash

**Approaches.** (a) _A `deletedAt` column, chosen:_ rows stay, so progress and links
come back as they were. (b) Copy to a trash table: the live tables stay simple, but
progress must be copied and rebuilt. (c) A third status, "trashed": loses whether the item
was published.

New nullable `deletedAt` (`timestamptz`) on `courses`, `course_sections` and `lessons`,
as TypeORM's `@DeleteDateColumn`, which hides those rows from normal reads.

**Moving to trash.** The existing `DELETE` endpoints now do this. A course takes its
sections and lessons with it, a section its lessons. All rows of one action get the same
`deletedAt`; rows already in the trash keep theirs. `updatedAt` does not change.

**Restoring** brings back the item and the rows with the same `deletedAt`. A lesson that was
trashed earlier on its own therefore stays in the trash.

- Status comes back as it was **(call)**. If it was published, the confirmation says it
  will be public again at once.
- A section or lesson goes to the end of its course or section.
- If its course or section is itself in the trash: 409, "Restore the course first" (or section).

**Emptying.** Nothing is deleted automatically **(call)**: no timer to run, and nothing
disappears unnoticed. "Delete forever" exists only in the trash and its confirmation says
student progress goes too.

**Slugs** stay reserved while an item is in the trash **(call)**, so it comes back at its old
address. A new course with the same title gets `-2` until the old one is deleted forever.
The slug check must therefore include trashed rows, or the unique index fails with a 500.

| Method | Path                             | Notes                                              |
| ------ | -------------------------------- | -------------------------------------------------- |
| GET    | `/admin/trash`                   | newest first, paginated: type, title, course, date |
| POST   | `/admin/trash/:type/:id/restore` | type is `course`, `section` or `lesson`            |
| DELETE | `/admin/trash/:type/:id`         | forever; 404 unless the item is in the trash       |

The list shows one row per action, not every lesson inside a trashed course.

`/admin/courses/trash` lists them, linked from the course list. After moving something to
the trash, a message offers Undo.

**Must stay true:** trashed content never appears in public pages, counts, the sitemap,
the outline or student progress, and cannot be edited or completed. `LessonService.update`
ignores the result of `lockCourse` today, so it needs an explicit check.

## Testing

Backend, against the test database:

- bulk: all or nothing, blank lesson, foreign or trashed id, unchanged lessons keep their date
- trash: hidden from every public and admin read and from progress; progress is back after a
  restore; a lesson trashed earlier stays; restore under a trashed parent; slug reuse;
  delete forever only from the trash
- the migration runs and reverts on a database with content

Frontend: selection and the bulk bar, restore and Undo, preview links, "View live" only when
public, the refresh route with and without a login, and a failed refresh after a good save.

In a production build, by hand: publish, edit and unpublish a lesson and load its public
page straight after each. The dev server caches differently, so it does not prove this.

## Order of work

Each step works on its own and can be released alone.

1. Refresh after a save (frontend only)
2. Trash (first, because bulk trash uses it)
3. Bulk actions
4. Preview and "View live" (frontend only)

The trash migration only adds columns. Once something is in the trash, reverting it would
bring those items back as live content, so back up first.

## Known, not fixed here

- Two people reordering one outline at the same time: the last save wins silently. Belongs
  with the roles work.

## Left to the builder

File layout, component structure, exact styling within the current admin look, icons and
message wording.

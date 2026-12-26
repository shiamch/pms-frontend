# Academy look for the public site: design

Status: approved and built, not committed or deployed.

**Mock-ups:** page "Academy (বাছাই)" of the "Learning platform: 10 design directions" artifact,
<https://claude.ai/artifact/9243g1amekJmPXQ1MppiHu#page-academy>. They set the look. Where this
document differs from them, this document wins.

## Why

A first-time visitor should see a professional place to learn programming in Bangla and be
reading the first lesson one click later, without an account. Today the home page is a plain blog
list in English and does not mention the courses.

## Goals

- Home, course list, course, lesson, blog, post and sign-in pages in the Academy look, on phones and desktop.
- Public interface text in Bangla, technical words in English. The admin panel stays English.
- A signed-in student continues at the right lesson.

## Not included

- Topics on courses and the topic buttons of the mock-up. They need a new field in the backend and the
  admin panel, and help only from about five courses.
- Search inside lessons. Course search covers title and excerpt, as the backend does now.
- Dark mode, share images, admin panel looks, new dependencies.
- Email and password accounts. They have their own design, `2026-12-27-student-email-login-design.md`, and follow this one.
- **Backend changes: none are needed for this part.**

## Approaches

| Way                                                        | For                                                                                            | Against                                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **A. Restyle the existing components (chosen)**            | Keeps caching, sign-in, progress, SEO and the admin preview, which already work and are tested | Touches many files                                                    |
| B. New components beside the old ones, switched at the end | Old site untouched until the switch                                                            | Everything exists twice; the admin preview shares these components    |
| C. Load a component library                                | Ready-made parts                                                                               | A new dependency for a handful of simple parts; still needs this look |

## Decisions

### Where the look differs from the mock-ups

1. **The lesson's finish button depends on who reads.** In the mock-up everyone gets "শেষ করে পরেরটায় যান".
   For a visitor without an account that would open the sign-in page in the middle of reading. So:

    | Reader                       | Main button                                              | Beside it                              |
    | ---------------------------- | -------------------------------------------------------- | -------------------------------------- |
    | Signed out, or not known yet | "পরের lesson" (a plain link)                             | "শেষ করা lesson জমা রাখতে sign in করুন" |
    | Signed in, not completed     | "শেষ করে পরেরটায় যান": saves, then opens the next lesson | –                                      |
    | Signed in, completed         | "পরের lesson"                                            | "শেষ করেছেন" and a small "বাতিল করুন"   |

    On the last lesson the signed-in button is "শেষ করুন" and stays on the page. For the others there is
    a "Course-এ ফিরে যান" link instead of "পরের lesson". If saving fails, the page stays and says so.

2. **No invented progress.** The dark band on the home page shows "৮টির মধ্যে ৩টি" in the mock-up. Real
   visitors get the text and a sign-in button. Signed-in students do not see the band.
3. **No latest posts on the home page**, as in the mock-up. The blog stays in the menu.
4. **Covers.** `coverImageUrl` if there is one. Otherwise a coloured block with a drawing, picked from words in
   the title: JavaScript, HTML/CSS, React, TypeScript, Node/API, Git, and a book for the rest.

### Pages

- **Home `/`:** tinted hero with "আজ কী শিখতে চান?" and course search (opens `/courses?q=…`). Then "সব course":
    - one course: one wide card with its lessons and a start button;
    - two or more: up to 6 cards, and a link to `/courses` when there are more;
    - none, or the backend is down: a short message.
      Then the sign-in band.
- **`/courses`:** tinted header with the search field, cards, pages. "“q”-এর সাথে মেলে এমন course নেই।" when nothing matches.
- **Course:** tinted header with cover, excerpt, totals and the start button; lessons grouped by section;
  the description beside them, or under them on a phone. Without a description the lessons take the full width.
- **Start button:** "প্রথম lesson শুরু করুন". For a signed-in student who completed something: "<title> থেকে পড়ুন", with the
  first lesson not completed. When all are completed: "আবার পড়ুন", with the first lesson.
- **Lesson:** outline on the left from 1024 px, otherwise a bar "course title · ২ / ৮" that opens the existing drawer.
- **Blog, post:** as in the mock-ups. A post ends with a card of the newest course, and without it when there is none.
- **Sign-in:** the card of the mock-up with the Google button only, the existing error messages and the "already signed in"
  state in Bangla. The email form and the signup pages come with the email login design.
- **Privacy and the three "not found" pages:** same header, footer and type, translated.

### Language

The site's frame carries `lang="bn"`, because the root `<html>` is shared with the English admin panel. Digits and
dates go through `Intl` with `bn`: "২০ ডিসেম্বর, ২০২৬". The admin panel keeps `formatDate`. The admin's course and
lesson previews show the Bangla page, because that is what visitors see; the bar above them stays English.

### Look

| Name         | Value     | Used for                                       |
| ------------ | --------- | ---------------------------------------------- |
| `brand`      | `#1D4ED8` | buttons, progress, search border               |
| `brand-dark` | `#173FAE` | links, current lesson                          |
| `brand-soft` | `#E3ECFD` | current lesson background                      |
| `tint`       | `#EEF3FC` | page headers, table heads                      |
| `ink`        | `#131A24` | text, code blocks, sign-in band                |
| `muted`      | `#55606E` | secondary text (6.4:1 on white, 5.7:1 on tint) |
| `line`       | `#DCE2E9` | borders                                        |

Fonts: Inter for Latin, Hind Siliguri for Bangla, JetBrains Mono for code, all through `next/font`, only on the
public site and the previews. Content is 1200 px wide with 24 px at the sides; reading columns are 720 px. Cards have
14 px corners, buttons 10 px and are at least 44 px high.

## What stays as it is

Addresses, caching and refresh tags, metadata and canonical links, the sitemap, Google sign-in and `returnTo`, progress
storage, Markdown sanitizing, and YouTube behaviour.

## Release

One pull request, frontend only, no migration. To go back, revert the merge.

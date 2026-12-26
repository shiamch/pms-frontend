# Student Email Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students sign up and sign in with email and password, or with Google, and share one account either way.

**Architecture:** A pending signup or password reset is a row in `student_email_codes`, bound to the browser by an httpOnly ticket cookie; the student row is written only after the code is right. Sessions, `returnTo` and Google stay as they are. The site adds five small forms on the Academy card and a `signedIn` action in the student store.

**Tech Stack:** Express 5, TypeORM 1.0, PostgreSQL, bcrypt, Jest; Next.js 16.4, React 19, Vitest. New: `nodemailer` (backend).

**Spec:** `docs/superpowers/specs/2026-12-27-student-email-login-design.md`

`BE/` is `../pms-backend`, `FE/` is this repository. Runs after Task 6 of `2026-12-27-academy-site.md`. Branch in both: `feat/student-email-login`. Committing waits for the owner.

## Global Constraints

- Arrow functions, `const` over `let`, never `var`, early returns, JSDoc on exported functions.
- Passwords, codes, tickets and email addresses are never logged, returned or put in an address. The one exception is the mail printed in the terminal when `NODE_ENV` is `dev`.
- Answers for known and unknown emails have the same status and body, and hash a password either way.
- Student sessions never open an admin route. The admin login does not change.
- Migrations only; the owner runs them outside the test database.
- Checks. BE: `pnpm lint:check && pnpm format:check && pnpm build && pnpm test`. FE: `pnpm lint && pnpm test && npx tsc --noEmit`.

## Review Focus

1. **Someone signs up with another person's email:** without the code there is no account, and the real owner can still sign up or use Google (Task 2).
2. **Two wrong codes sent at the same moment:** both count; the sixth try fails even with the right code (Task 2).
3. **The same email signs up in two browsers and both enter their code:** one account, no 500; the second is told to sign in (Task 2).
4. **A Google student signs in again after typing a name at signup:** the typed name stays (Task 3).
5. **The tab reloads while the student reads the mail on a phone:** the code page still works (Task 5).

---

### Task 1: Mail

**Files:**

- Create: `BE/src/common/mail/mailer.ts`, `BE/src/common/mail/smtp.mailer.ts`, `BE/tests/config/mail.spec.ts`
- Modify: `BE/src/config/index.ts`, `BE/package.json`, `BE/README.md`

**Interfaces (produced):**

- `interface Mailer { isConfigured(): boolean; send(mail: { to: string; subject: string; text: string }): Promise<void> }`
- `mailer: Mailer`, chosen from the config: SMTP, terminal (`dev` without SMTP), or not configured
- `Config.SMTP: { host; port; user; password; from } | null`

- [ ] Tests, see them fail: no values gives `null`; all five give the object with a numeric port; four of five throw an error that names the missing one.
- [ ] Implement with `nodemailer`, a 10 s timeout, TLS required, and no credentials or addresses in errors.
- [ ] Run the checks.

### Task 2: Signup with a code

**Files:**

- Create in `BE/src/modules/students/password/`: `student-email-code.entity.ts`, `email-code.service.ts`, `password.service.ts`, `student-password.controller.ts`, `student-password.routes.ts`, `student-password.validators.ts`, `mails.ts`; migration `AddStudentPasswords`; `BE/tests/students/signup.spec.ts`
- Modify: `student.entity.ts`, `student-cookies.ts`, `rateLimiters.ts`, `app.ts`, `data-source.ts` if entities are listed there

**Interfaces (produced):**

- `Student` gains `firstName`, `lastName` (varchar 100, nullable) and `passwordHash` (text, nullable, `select: false`)
- `student_email_codes`: `purpose` (`signup` or `reset`), `email`, `ticketHash` (unique), `codeHash`, `firstName`, `lastName`, `passwordHash`, `attempts`, `sends`, `expiresAt`, `createdAt`
- `EmailCodeService.start(input): Promise<{ ticket: string; code: string }>`, `resend(ticket)`, `consume(ticket, code, purpose, manager)`
- `PasswordService.hash(password)`, `matches(password, hash: string | null)`: compares with a fixed dummy hash for `null`
- Routes under `/api/v1/student-auth`: `POST /signup` 202, `POST /signup/verify` 200 `{ student }`, `POST /code/resend` 202
- Errors: 400 wrong code or bad field, 409 account made meanwhile, 410 expired, used up or no ticket, 429 too many, 503 no mail

- [ ] Tests with a fake mailer, see them fail: every rule 1, 3, 4, 5 and 8 of the spec that concerns signup, Review Focus 1 to 3, and that a response or log never contains the password, code or ticket.
- [ ] Generate the migration against a scratch database; run it up, down and up there.
- [ ] Implement. `codeHash` is SHA-256 of ticket and code together, so a leaked table cannot be searched for codes. A try is counted by one `UPDATE … WHERE attempts < 5` before comparing. Expired rows older than 24 hours are deleted when a new one starts.
- [ ] The ticket cookie copies the options of `studentOAuth`, lives 15 minutes, and is cleared after success.
- [ ] Run the checks.

### Task 3: Sign-in, forgotten password and Google

**Files:**

- Modify: the controller, routes and validators of Task 2, `session.service.ts`, `student.service.ts`, `rateLimiters.ts`, `BE/README.md`
- Create: `BE/tests/students/password.spec.ts`; modify `BE/tests/students/google.spec.ts`

**Interfaces (produced):**

- `POST /signin` 200 `{ student }`, `POST /password/forgot` 202, `POST /password/reset` 200 `{ student }`
- `SessionService.deleteAll(studentId: number): Promise<void>`

- [ ] Tests, see them fail:
    - right and wrong password; unknown email and Google-only student get the same 400 as a wrong password;
    - the eleventh failure for one email answers 429, and another email still works;
    - reset sets the password, ends the other sessions, and starts one here; the code cannot be used twice, and a signup code does not work for a reset;
    - forgotten password for an unknown email: 202, no mail;
    - a Google student sets a first password, then both ways open the same student with the same progress;
    - a password student uses Google: same student, typed name kept, picture taken from Google;
    - `/student/self` never returns `passwordHash`.
- [ ] Implement. For a forgotten password the answer goes out before the mail is sent, so its time tells nothing; a failed mail is logged without the address.
- [ ] README: routes, SMTP setup, account rules. Run the checks.

### Task 4: Login and signup pages

**Files:**

- Create in `FE/src/components/public/auth/`: `AuthCard.tsx`, `FormField.tsx`, `SignInForm.tsx`, `SignUpForm.tsx`, `auth-messages.ts` and a test for each form; `FE/src/app/(public)/signup/page.tsx`
- Modify: `(public)/login/page.tsx`, `SignInPanel.tsx`, `GoogleButton.tsx`, `src/lib/student/{student-api,StudentProvider,login-href}.ts*`

**Interfaces (produced):**

- `signUp(input)`, `verifySignUp(code)`, `resendCode()`, `signIn(email, password)`, `forgotPassword(email)`, `resetPassword(code, password)`; all but the 202 ones resolve to `Student`; they reject with `AuthRequestError { status: number; field?: string }`
- `signedIn(student: Student): void` from `StudentProvider`: sets the student and forgets the progress of whoever was there before
- `authHref(path: '/login' | '/signup' | '/signup/code' | '/forgot-password' | '/reset-password', returnTo: string): string`
- `authMessage(status: number, form): string`

- [ ] Tests, see them fail: a good sign-in calls `signedIn` and `router.replace(returnTo)`; 400 shows "Email বা password মিলছে না।" and keeps the email; 429, 503 and no connection each have their own message; empty fields and a short password are marked beside the field without a request; two quick presses send one request; the links keep `returnTo`; the Google button is on both pages.
- [ ] Build both on `AuthCard`. Fields have real labels and the `autocomplete` values of the mock-up.
- [ ] Run the checks.

### Task 5: Code and password pages

**Files:**

- Create: `CodeForm.tsx`, `ForgotForm.tsx`, `ResetForm.tsx`, `pending-email.ts` in the same folder, with tests; pages `signup/code`, `forgot-password`, `reset-password` under `(public)`
- Modify: `(public)/privacy/page.tsx`, `FE/README.md`

**Interfaces (produced):**

- `rememberEmail(email)`, `rememberedEmail()`, `forgetEmail()`: `sessionStorage`, only to show the address again; the pages work without it

- [ ] Tests, see them fail: pasted codes with spaces and Bangla digits are accepted; 410 offers a new start; "আবার পাঠান" confirms, and waits 60 s before the next; 409 leads to sign-in; without a remembered email the page says "আপনার email-এ"; success forgets the email.
- [ ] Build them. One text input with `inputmode="numeric"` and `autocomplete="one-time-code"`.
- [ ] Privacy text as in the spec. The owner reads it before release.
- [ ] Run the checks.

### Task 6: Check it all together

- [ ] Production build with a scratch backend, database and a local mail catcher on free ports; leave the owner's servers and database alone.
- [ ] In a browser at 390 and 1280 px: signup from the middle of a lesson and back to it, sign-out, sign-in, forgotten password on a second browser, wrong and expired codes, no mail service, keyboard only, and a password manager's saved login.
- [ ] Google with a fake provider, both orders of linking. A real Google account and a real mailbox are the owner's to try before release.
- [ ] Admin login and an admin route with a student session: unchanged and refused.
- [ ] One independent security review of both branches; fix what is real; run all checks again.

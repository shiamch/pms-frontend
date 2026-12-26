# Student accounts with email and password: design

Status: approved and built, not committed or deployed.

**Mock-ups:** login, signup, code, forgotten password and new password, on the page "Academy (বাছাই)":
<https://claude.ai/artifact/9243g1amekJmPXQ1MppiHu#page-academy>.

## Why

Students can only sign in with Google today. The owner wants them to choose: first name, last name, email and
password, or Google, both for signing up and for signing in.

## Goals

- Sign up and sign in with email and password, beside Google.
- One person has one account and one progress, whichever way they sign in.
- A forgotten password can be replaced without help from the owner.
- Nobody can open or prepare an account on someone else's email.

## Not included

- A profile page, changing the email or name, deleting an account from the site.
- Changing the password while signed in; "Password ভুলে গেছেন?" does that.
- Two-step sign-in, other providers, newsletters. Reading still needs no account.
- Anything about the owner's admin login. Students stay in their own table with their own sessions.

## Approaches for proving the email

| Way                                              | For                                                                                                 | Against                                                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **A. A 6-digit code typed on the site (chosen)** | Stays in the same tab, so the student returns to their lesson; works when mail is on another device | Needs an email service; codes need a limit on guesses                                                     |
| B. A link in the email                           | Familiar                                                                                            | Clicking a link from a signup someone else started would activate the account with that person's password |
| C. No check                                      | No email service                                                                                    | Anyone can take someone's email first; linking with Google becomes unsafe; a forgotten password is final  |

## Rules

1. **An account exists only after the code is entered.** Until then the details wait in a separate table for 15 minutes.
2. **Same email, same account.** Google already links by verified email, and now both ways are verified:
    - signed up with a password, later uses Google: same account;
    - signed up with Google, later wants a password: "ভুলে গেছেন?" sets the first one.
3. **The site never says whether an email has an account.** Signing up with a known email shows the same page; the
   mail then says that there is an account already and has no code. A forgotten password for an unknown email shows
   the same page and sends nothing. A failed sign-in always says "Email বা password মিলছে না।"
4. **Codes:** 6 digits, 15 minutes, 5 tries, only in the browser that asked. At most 3 mails per request and 10 per
   address in 24 hours, resends included. One visitor (IP) can ask for 3 codes per address in 24 hours, so a stranger
   cannot easily use up the mails of someone else.
5. **Passwords:** at least 8 characters and at most 72 bytes, the most bcrypt reads. No other rules. Stored as a bcrypt
   hash, never logged or returned.
6. **A new password signs out every other device** and signs in this one.
7. **Sign-in tries:** 10 failures per email and address of the visitor, and 50 per address of the visitor, in 15 minutes.
8. **Names:** first and last name are both required, at most 100 characters each. The site shows "first last". A Google
   sign-in later does not overwrite a name the student typed; the picture still comes from Google.
9. **Return:** after every way in, the student lands where they were, by the existing `returnTo` rule. Email, code and
   password never appear in an address.

## Email service

The backend cannot send mail now. It gets one general SMTP setup, so any provider works:
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`.

- None set in production: signup and forgotten password answer "এখন email পাঠানো যাচ্ছে না।"; Google and existing
  passwords keep working.
- Only some set: the backend does not start, and names what is missing.
- None set in development: the mail is printed in the backend's terminal.

**The owner must** choose a provider, prove the domain there (SPF and DKIM), and set these values before release.
Needs one new backend dependency, `nodemailer`.

## Pages

| Address            | Page                                                                  |
| ------------------ | --------------------------------------------------------------------- |
| `/login`           | Google, or email and password; links to signup and forgotten password |
| `/signup`          | Google, or first name, last name, email, password                     |
| `/signup/code`     | the code; send again                                                  |
| `/forgot-password` | email                                                                 |
| `/reset-password`  | the code and the new password                                         |

All are `noindex`. Someone already signed in sees the existing "Continue" state. Errors appear above the form and beside
the field they belong to, and what was typed stays, except passwords after a failed sign-in. The privacy page says what
is stored now, that passwords are stored only as a hash, and that a mail service receives the address.

## Release

1. Set the SMTP values. 2. Back up the database and run the migration. 3. Deploy the backend. 4. Deploy the frontend.

The migration only adds columns and a table. Reverting it deletes all student passwords; those students could still
use Google with the same email.

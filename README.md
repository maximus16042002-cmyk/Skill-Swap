# Skill Swap

A web app where Mount Carmel College students swap skills with each other. You list what you can teach and what you want to learn. The app finds students where it works both ways, and you send them a swap request. Once they accept, you chat, schedule a session, and review each other afterwards.

I built it for the Agile Software Engineering course in my 5th semester (BCA).

**Staging preview:** https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
(Firebase Hosting preview channel. It expires on 10 December 2026.)

## What it does

- **College email sign-up.** Only `@mccblr.edu.in` emails can register, and the email has to be verified before a profile is created. The Firestore rules check both again when the profile is created, so it's not only the UI.
- **Two-way matching.** If they teach something you want, that's 50%. If you teach something they want, that's another 50%. Shared free days, interests and ratings are used to break ties.
- **Swap requests.** A request is `pending` until the other student accepts or declines it. The sender can cancel. The allowed status changes are enforced in the security rules.
- **Real-time chat.** Accepting a request opens a chat between the two students (Firestore listeners). It has unread counts and read receipts.
- **Sessions and reviews.** Propose a time and place, the other person confirms, and you can export it to Google Calendar or as an `.ics` file. After the session, both students have to mark it complete before either can leave a review.
- **XP and leaderboard.** Completed sessions and reviews give XP, levels and badges.
- **Admin console** at `/admin`. Admins are listed in an `admins` collection. They can see usage charts, override a request's status, remove reviews and post announcements.

There are also some smaller extras: a study planner (built-in templates matched by keyword, not AI), a video call button that opens a Jitsi Meet room, a shared notes drawer in chat, and a printable certificate.

## Tech stack

- React 19, Vite 6, React Router 7, Tailwind CSS, Framer Motion
- Firebase Authentication, Cloud Firestore (with security rules), Firebase Hosting
- Tests: Node's built-in test runner, `@firebase/rules-unit-testing` with the Firestore emulator, Playwright, `@axe-core/playwright`
- CI on GitHub Actions: lint, tests, build, CodeQL, Semgrep, Gitleaks, dependency checks

## Running it locally

You need Node 20+. The Firebase emulators also need Java 21.

```bash
npm install
```

To run against your own Firebase project, copy `.env.example` to `.env.local` and fill in your config, then:

```bash
npm run dev
```

To run fully offline with the Firebase emulators and some seed data:

```bash
# terminal 1
npm run emulators

# terminal 2
npm run seed
npm run dev:emu
```

Don't commit `.env.local` or any real credentials.

## Tests

There are about 165 automated checks:

| Command | What it runs |
| --- | --- |
| `npm test` | 73 checks: matching, XP, sessions, URL sanitising, email and admin guards, swap request logic |
| `npm run test:rules` | 70 Firestore rules tests against the emulator (ownership, verified email, status changes, admin access) |
| `npm run test:e2e` | 22 Playwright tests: public pages, route guards, forms, mobile layouts, axe-core accessibility checks |
| `npm run lint` / `npm run check:bundle` | ESLint and a bundle size budget |

More detail is in [TESTING.md](TESTING.md). Security notes are in [SECURITY.md](SECURITY.md).

## Screenshots

- Two accounts chatting: `audit-results/phase3_5/screenshots/01_messaging_two_way.png`
- Session confirmed and reviewed: `audit-results/phase3_5/screenshots/02_session_confirmed.png`, `03_session_reviewed.png`
- Email verification on staging: `audit-results/phase5/screenshots/02_staging_verify_email.png`
- Admin console: `audit-results/phase3_5/screenshots/04_admin_console.png`

# Skill Swap

A web app where college students swap skills with each other. You list what you can teach and what you want to learn. The app finds students where it works both ways, and you send them a swap request. Once they accept, you chat, schedule a session, and review each other afterwards.

I built it for the Agile Software Engineering course in my 5th semester (BCA) at Mount Carmel College, Bengaluru, which has since become Mount Carmel University. It started as MCC-only and is now open to any college.

**Live site:** https://skill-swap-e22dc.web.app
(You need a college email ending in `.edu.in`, `.ac.in` or `.edu` to sign up.)

![Landing page: a coral arrow that says “You teach me Figma.” above a green arrow, pointing the other way, that says “I teach you Python.”](docs/images/landing.png)

## What it does

You sign up with a college email and verify it. The domain has to end in `.edu.in`, `.ac.in` or `.edu`. Your profile only gets created after that, and the Firestore rules check the domain and verification again at that point, so it isn't just the UI doing it.

Your college comes from your email domain, so nobody can claim a college they aren't at. Discover shows it for students from other colleges, and can show only your own college, because most sessions happen in person.

Matching looks at both directions. If someone teaches a skill you want, that's 50%. If you teach a skill they want, that's another 50%. When two people score the same, shared free days, shared interests and ratings decide the order.

A swap request stays `pending` until the other student accepts or declines it, and the sender can cancel it. The security rules only allow those status changes. Once a request is accepted, the two students get a chat (Firestore listeners, with unread counts and read receipts).

From the chat you can propose a session time and place. The other person confirms it, and either of you can add it to Google Calendar or download an `.ics` file. After the session both students have to mark it complete, and only then can they review each other. XP comes from your profile, the skills you list and your reviews, and it feeds the levels, badges and leaderboard.

Admins (listed in an `admins` collection) get a console at `/admin` with usage charts. They can override a request's status, remove reviews and post announcements.

Smaller extras: a study planner (built-in templates matched by keyword, not AI), a video call that runs in a Jitsi Meet room, a private notes drawer beside each chat, and a printable certificate that sums up your activity. No college issues it, and it says so.

## The design

Every swap is drawn the same way: a coral arrow for what someone teaches you, and a green arrow going back for what you teach them. Those two colours are only used for that. An outlined arrow is a side that's still missing, and the two close up once both people say yes. It works from phones to wide screens, in light and dark mode.

| Home | Discover |
| --- | --- |
| ![Home, with two students waiting for an answer and the next session](docs/images/home.png) | ![Discover, a list of students with what each side would teach](docs/images/discover.png) |

![Home, Discover and a chat on a phone, the chat in dark mode](docs/images/phone.png)

These are from the local demo, so the students in them are sample data. There is also a picture of [a chat on a wide screen](docs/images/chat.png), and [the old design next to this one](docs/images/before-after.jpg).

## Tech stack

- React 19, Vite 6, React Router 7, Tailwind CSS, Framer Motion
- Firebase Authentication, Cloud Firestore (with security rules), Firebase Hosting
- Tests: Node's built-in test runner, `@firebase/rules-unit-testing` with the Firestore emulator, Playwright, `@axe-core/playwright`
- CI on GitHub Actions: lint, tests, build, CodeQL, Semgrep, Gitleaks, dependency checks

## Running it locally

You need Node 20+. The Firebase emulators also need Java 21 or newer.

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

There are 170 automated checks:

| Command | What it runs |
| --- | --- |
| `npm test` | 73 checks: matching, XP, sessions, URL sanitising, email and admin guards, swap request logic |
| `npm run test:rules` | 72 Firestore rules tests against the emulator (ownership, college email, verified email, status changes, admin access) |
| `npm run test:e2e` | 25 Playwright tests: public pages, route guards, forms, sign-up to Home, the admin console, mobile layouts, axe-core accessibility checks |
| `npm run test:all` | All of the above, one after the other |
| `npm run lint` / `npm run check:bundle` | ESLint and a bundle size budget |

The rules and browser tests start the emulators themselves and never touch the real Firebase project. More detail is in [TESTING.md](TESTING.md). Security notes are in [SECURITY.md](SECURITY.md).

## Credits

- Typeface: [Gabarito](https://fonts.google.com/specimen/Gabarito), SIL Open Font License ([licence](src/assets/fonts/OFL.txt))
- The rows of skills that move as you scroll are based on ScrollVelocity from [React Bits](https://reactbits.dev), MIT + Commons Clause ([licence](src/components/landing/ScrollVelocity.LICENSE.txt))
- Icons: [Lucide](https://lucide.dev), ISC License

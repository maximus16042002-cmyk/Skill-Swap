# Security

## Reporting a problem

If you find a security bug or a leaked secret, please don't open a public issue with the details. Contact me (the repo owner) directly, or the project coordinator in the Department of Computer Science at Mount Carmel College. Say which files are affected and how to reproduce it.

## How access is controlled

**Students** sign in with Firebase email/password. The register page only accepts college emails whose domain ends in `.edu.in`, `.ac.in` or `.edu` (`isValidCollegeEmail`) and blocks reserved prefixes like `admin@`. A Firestore profile is only created after the email is verified.

**Admins** are checked on the server through the `/admins/{uid}` allow-list in [`firestore.rules`](firestore.rules). The demo admin password only works when Firebase isn't configured or when running on the emulators. It's turned off on a real deployment.

## Firestore rules

- Anything not matched explicitly is denied (`match /{document=**} { allow read, write: if false; }`).
- Each collection checks required fields, allowed fields, string lengths and array sizes.
- `users`: creating a profile needs a college email (`isCollegeEmail`) that is verified in the auth token. Lookalikes such as `x@edu.in.evil.com` are rejected.
- `swapRequests`: `pending` can go to `accepted` or `rejected` (receiver only) or `cancelled` (sender only). The proposal itself can't be edited while changing status.
- `conversations` and `messages`: only the two students in the swap can read or write. Messages can't be edited or deleted. Admins can't read them.
- `sessions`: to mark a session complete, each student can only add their own UID, and only after `scheduledAt` has passed.
- `reviews`: one review per student per session, using the document ID `${sessionId}_${reviewerUid}`.
- `notifications`: links must be internal app routes (`^/[A-Za-z0-9/_?=&-]*$`), so a notification can't send you to another site.

## Links in the UI

Profile links and meeting links go through [`safeUrl()`](src/utils/format.js). It only allows `http:` and `https:`, so `javascript:` and `data:` URLs are dropped.

Security headers, including a Content Security Policy, are set in [`firebase.json`](firebase.json).

## Secrets

- Never commit `.env`, `.env.local`, `.env.production` or any Firebase Admin service account JSON. They're all in `.gitignore`.
- The `VITE_FIREBASE_*` values are the public web config, not private keys. The API key should still be restricted to the hosting domain in Google Cloud Console.
- `firebase-admin` is not used anywhere in the frontend.
- [`.github/workflows/secrets.yml`](.github/workflows/secrets.yml) runs Gitleaks over the full git history using [`.gitleaks.toml`](.gitleaks.toml).

## Known gaps

These still need to be done before a real public launch:

1. The college-email and verified-email checks only run when a profile is created. Other collections only check that the user is signed in. A Firebase Auth blocking function, or the same check on every collection, would be stricter.
2. Firebase App Check (reCAPTCHA) isn't turned on yet, so nothing stops a script from using up the Firestore and Auth quotas.
3. The Firebase web API key isn't yet limited to the production domain in Google Cloud Console.
4. Some real colleges use domains outside `.edu.in`, `.ac.in` and `.edu` (for example a plain `.in` or `.com`). Their students can't sign up yet. An admin-managed allow-list of extra college domains would fix that.
5. A domain ending in `.edu.in` or `.ac.in` shows someone has an address there, not that they are currently a student.

# Security

## Reporting a problem

If you find a security bug or a leaked secret, please don't open a public issue with the details. Contact me (the repo owner) directly, or the project coordinator in the Department of Computer Science at Mount Carmel College. Say which files are affected and how to reproduce it.

## How access is controlled

**Students** sign in with Firebase email/password. The register page only accepts `@mccblr.edu.in` emails (`isValidMccEmail`) and blocks reserved prefixes like `admin@`. A Firestore profile is only created after the email is verified.

**Admins** are checked on the server through the `/admins/{uid}` allow-list in [`firestore.rules`](firestore.rules). The demo admin password only works when Firebase isn't configured or when running on the emulators. It's turned off on a real deployment.

## Firestore rules

- Anything not matched explicitly is denied (`match /{document=**} { allow read, write: if false; }`).
- Each collection checks required fields, allowed fields, string lengths and array sizes.
- `users`: creating a profile needs a `@mccblr.edu.in` email and a verified email in the auth token.
- `swapRequests`: `pending` can go to `accepted` or `rejected` (receiver only) or `cancelled` (sender only). The proposal itself can't be edited while changing status.
- `conversations` and `messages`: only the two students in the swap can read or write. Messages can't be edited or deleted. Admins can't read them.
- `sessions`: to mark a session complete, each student can only add their own UID, and only after `scheduledAt` has passed.
- `reviews`: one review per student per session, using the document ID `${sessionId}_${reviewerUid}`.
- `notifications`: links must be internal app routes (`^/[A-Za-z0-9/_?=&-]*$`), so a notification can't send you to another site.

## Links in the UI

Profile links and meeting links go through [`safeUrl()`](src/utils/format.js). It only allows `http:` and `https:`, so `javascript:` and `data:` URLs are dropped.

## Secrets

- Never commit `.env`, `.env.local`, `.env.production` or any Firebase Admin service account JSON. They're all in `.gitignore`.
- The `VITE_FIREBASE_*` values are the public web config, not private keys. The API key should still be restricted to the hosting domain in Google Cloud Console.
- `firebase-admin` is not used anywhere in the frontend.
- [`.github/workflows/secrets.yml`](.github/workflows/secrets.yml) runs Gitleaks over the full git history using [`.gitleaks.toml`](.gitleaks.toml).

## Known gaps

These still need to be done before a real public launch:

1. **Domain check outside profile creation.** The `@mccblr.edu.in` and verified-email checks are in the rules for creating a profile. Other collections only check that the user is signed in. A Firebase Auth blocking function, or the same check on every collection, would be stricter.
2. **App Check.** Firebase App Check (reCAPTCHA) isn't turned on yet, so there's no protection against scripted abuse of the Firestore and Auth quotas.
3. **API key restriction.** The Firebase web API key should be limited to the production domain in Google Cloud Console.

Security headers, including a Content Security Policy, are set in [`firebase.json`](firebase.json).

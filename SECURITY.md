# Security Policy & Hardening Guide — Skill Swap

## 1. Reporting a Vulnerability

If you discover a security vulnerability, exposed secret, or authorization flaw in **Skill Swap**:

1. **Do not** open a public GitHub Issue containing exploit details or credentials.
2. Report findings privately to the repository maintainer or Department of Computer Science & Applications project coordinator at Mount Carmel College.
3. Include affected file paths, reproduction steps, and potential impact.

---

## 2. Security Architecture & Controls

### Authentication & Role-Based Access Control
- **Student Authentication**: Enforced via Firebase Authentication (`Email/Password`). Institutional restriction (`@mccblr.edu.in`) is checked on registration in the UI (`isValidMccEmail`) and reserved prefixes (`admin@`) are blocked from student registration.
- **Administrator Authorization**: Production admin access is enforced server-side via the `/admins/{uid}` allow-list in [`firestore.rules`](firestore.rules). Local presentation/demo fallback passwords are strictly gated behind `!isFirebaseConfigured || usingEmulators` and disabled in configured live Firebase deployments.

### Cloud Firestore Security Rules (`firestore.rules`)
- **Default Deny**: `match /{document=**} { allow read, write: if false; }` denies all unmapped collections.
- **Schema & Bounds Validation**: Every collection enforces required keys, allowed keys, string lengths, and array size limits.
- **Server-Side State Machines**:
  - `swapRequests`: `pending -> accepted | rejected` (receiver only) or `cancelled` (sender only); proposal details cannot be altered during state transitions.
  - `conversations` & `messages`: Restricted strictly to the two swap participants; messages are immutable (`update` and `delete` denied); admins cannot read private messages.
  - `sessions`: Dual-confirmation completion requires both participants to append only their own UID after `scheduledAt <= request.time`.
  - `reviews`: One review per participant per completed session enforced by composite document ID `${sessionId}_${reviewerUid}`.
  - `notifications`: Internal app route regex (`^/[A-Za-z0-9/_?=&-]*$`) prevents phishing redirects.

### Client-Side Input & Link Safety
- External links (`student.links` and `session.meetingLink`) are validated through [`safeUrl()`](src/utils/format.js), allowing only `http:` and `https:` protocols and neutralizing `javascript:` or `data:` URI injection.

---

## 3. Secret-Handling Requirements

- **Never commit** `.env`, `.env.local`, `.env.production`, or Firebase Admin SDK service-account JSON files (`*serviceAccount*.json`, `*firebase-adminsdk*.json`). All are excluded in `.gitignore`.
- **Firebase Web SDK Config vs. Private Secrets**: Values prefixed with `VITE_FIREBASE_*` identify the public Firebase project to browser clients and are not private backend secrets. However, API key HTTP referrer restrictions should still be configured in Google Cloud Console before public deployment.
- **Zero Admin SDK in Frontend**: `firebase-admin` is never imported or bundled in frontend code.
- **Secret Scanning**: [`.github/workflows/secrets.yml`](.github/workflows/secrets.yml) runs Gitleaks with full commit history scanning (`fetch-depth: 0`) against [`.gitleaks.toml`](.gitleaks.toml).

---

## 4. Known Limitations & Pre-Deployment Requirements

Before deploying **Skill Swap** to a public URL, the following manual controls must be completed:

1. **Server-Side Email Domain & Verification Enforcement**: Currently `@mccblr.edu.in` domain validation is enforced in the client UI, while `firestore.rules` validates general email syntax. Before public launch, update `firestore.rules` (or add a Firebase Auth Blocking Function) to require `request.auth.token.email.matches('.*@mccblr\\.edu\\.in$') && request.auth.token.email_verified == true`.
2. **Content Security Policy (CSP)**: Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) are configured in [`firebase.json`](firebase.json). A strict `Content-Security-Policy` requires hashing or externalizing the inline theme script in [`index.html`](index.html) and testing against Vite chunks, Google Fonts, Firebase endpoints, and `meet.jit.si`.
3. **Firebase App Check**: Enable Firebase App Check (reCAPTCHA Enterprise or v3) in Firebase Console to protect Firestore/Auth quotas against automated abuse.
4. **Google Cloud API Key Restrictions**: Restrict the Firebase Web API key to your production hosting domain(s) in Google Cloud Console.

---

## 5. Severity Classification & Remediation SLA

| Severity | Examples | Target Action |
|---|---|---|
| **Critical** | Exposed private key/Admin SDK credential, public read/write Firestore rules, auth bypass in production | Immediate secret rotation / deployment halt; fix before any merge |
| **High** | Stored/Reflected XSS, privilege escalation, high-severity production dependency CVE | Fix before release; block PR merge |
| **Medium** | Missing security headers, weak client-only domain validation, dev dependency CVEs | Document, triage, and remediate in current sprint |
| **Low / Info** | Bundle size warnings, minor accessibility hints, lint warnings | Track and resolve incrementally |

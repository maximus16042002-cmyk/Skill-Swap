# Skill Swap — Peer-to-Peer Campus Skill Exchange Platform

**Temporary Staging Preview:** [https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app](https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app)  
*(Temporary 7-day Firebase Hosting preview channel — expires December 10, 2026 · Project: `skill-swap-e22dc` · Channel: `skillswap-staging`)*

---

## Overview & Problem Statement

University students possess diverse, complementary skills — from Python, React, and Data Science to UI/UX Design, Public Speaking, and Languages — yet lack a structured, trusted campus network to exchange knowledge peer-to-peer without financial barriers.

**Skill Swap** is a full-stack campus skill-exchange web application built for Mount Carmel College (`@mccblr.edu.in`). It pairs students through bidirectional skill matching, enforces verified campus-only onboarding, and supports end-to-end collaboration from discovery and swap proposals to real-time messaging, study session scheduling, and verified peer reviews.

---

## Core Features

* **Campus-Verified Authentication & Onboarding:**
  * Restricts registration to `@mccblr.edu.in` email addresses.
  * Enforces Firebase email verification (`sendEmailVerification`, `applyActionCode`, `getIdToken(true)`) before initializing Firestore student profiles, with idempotent recovery for incomplete accounts.
* **Smart Peer Discovery & Matching:**
  * Two-way and one-way skill matching algorithm ranking peers by teaching/learning overlap, availability, interests, XP, and ratings.
  * Multi-facet filtering (skill, category, course, academic year, availability day, saved bookmarks).
* **Swap Request Lifecycle:**
  * Full state-machine workflow (`pending` → `accepted` / `rejected` / `cancelled`) enforced by Cloud Firestore Security Rules.
* **Real-Time Messaging & Shared Scratchpad:**
  * Dedicated per-swap conversation threads (`conversations/{swapRequestId}/messages`) with live unread indicators, read receipts, quick replies, and a collaborative scratchpad drawer.
* **Session Scheduling, Completion & Reviews:**
  * Propose, confirm, decline, or cancel study sessions with `.ics` & Google Calendar export.
  * Dual-confirmation session completion (both participants confirm) unlocking verified 5-star reviews and XP progression.
* **Gamification & Administrative Console:**
  * Leveling, XP, campus leaderboard, mentorship certificates, and role-based Admin Console (`/admin`) gated by server-trusted `/admins/{uid}` allow-lists and custom claims.

---

## Technology Stack

* **Frontend:** React 19, Vite 6, React Router 7 (`BrowserRouter`), Tailwind CSS, Framer Motion, Lucide Icons
* **Backend & Hosting (BaaS):** Firebase Authentication, Cloud Firestore, Firebase Hosting
* **Testing & QA:** Playwright, `@axe-core/playwright`, Node Test Runner, `@firebase/rules-unit-testing`, Firebase Auth & Firestore Emulators, Lighthouse
* **Security & CI/CD:** GitHub Actions, CodeQL, Semgrep, Google OSV-Scanner, Aqua Trivy, Gitleaks, Dependabot, Grafana k6

---

## Architecture

```
+-----------------------------------------------------------------------+
|                        React 19 SPA (Vite 6)                          |
|  Public: /, /login, /register, /verify-email, /admin/login            |
|  Protected Student Routes: /dashboard, /discover, /requests,          |
|                            /messages, /sessions, /profile,            |
|                            /achievements, /leaderboard                |
|  Protected Admin Route: /admin (Server-verified /admins/{uid} RBAC)   |
+-----------------------------------+-----------------------------------+
                                    |
         +--------------------------+--------------------------+
         v                                                     v
+------------------------+                          +------------------------+
|  Firebase Auth         |                          |  Cloud Firestore       |
|  - @mccblr.edu.in      |                          |  - Strict Rules        |
|  - Email Verification  |                          |  - email_verified ==   |
|  - ID Token Claims     |                          |    true enforcement    |
+------------------------+                          +------------------------+
```

---

## Local & Firebase Emulator Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env.local` (for your own Firebase project) or use `.env.emulator` for local emulators. Never commit `.env*.local` files or real credentials.
3. **Run locally with Firebase Emulators (JDK 21+ required):**
   ```bash
   # Terminal 1: Start Auth + Firestore Emulators
   npm run emulators

   # Terminal 2: Seed synthetic campus data & run dev server
   npm run seed
   npm run dev:emu
   ```

---

## Automated Testing & Quality Assurance

| Suite | Command | Coverage |
| :--- | :--- | :--- |
| **Unit & Auth Security Tests** | `npm test` | Matching, gamification, sessions, URL XSS sanitization, email/admin guards, Sprint 6 request logic (73 checks) |
| **Firestore Security Rules** | `npm run test:rules` | 70 emulator tests covering ownership, `email_verified`, state machines, and RBAC |
| **Core E2E & Accessibility** | `npm run test:e2e` | Public flows, route guards, forged `localStorage` rejection, responsive layouts, `axe-core` |
| **Bundle & Lint** | `npm run lint && npm run check:bundle` | ESLint static checks and chunk budget enforcement |

---

## Security & QA Highlights

* **Zero Known Vulnerabilities:** Verified with Google OSV-Scanner (`490` packages) and `npm audit` (`0` vulnerabilities).
* **Strict Security Headers:** Served on Firebase Hosting with Content Security Policy (CSP), HSTS, `X-Frame-Options: SAMEORIGIN`, and `X-Content-Type-Options: nosniff`.
* **Accessibility:** Audited across 12 routes with `axe-core` (0 critical WCAG 2.1 A/AA violations).

---

## Workflow Screenshots

* Two-Account Messaging: `audit-results/phase3_5/screenshots/01_messaging_two_way.png`
* Session Confirmation & Review: `audit-results/phase3_5/screenshots/02_session_confirmed.png`, `audit-results/phase3_5/screenshots/03_session_reviewed.png`
* Email Verification (Live Staging): `audit-results/phase5/screenshots/02_staging_verify_email.png`
* Admin Control Center (Emulator): `audit-results/phase3_5/screenshots/04_admin_console.png`

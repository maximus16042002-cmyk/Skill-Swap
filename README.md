# Skill Swap

[![Skill Swap CI](https://github.com/maximus16042002-cmyk/Skill-Swap/actions/workflows/ci.yml/badge.svg)](https://github.com/maximus16042002-cmyk/Skill-Swap/actions)

> **Peer-to-Peer Skill Exchange Web Application**  
> *Academic Mini-Project for Agile Software Engineering (Mount Carmel College)*

---

## 📌 Project Overview

**Skill Swap** is an Agile Software Engineering mini-project crafted exclusively for **Mount Carmel College (MCC)** students in Bengaluru. It enables students to discover peers who can teach skills they want to learn, while offering their own skills in reciprocal exchange — fostering a collaborative, non-monetary learning community on campus.

### Problem Being Solved
College students frequently want to learn complementary practical skills (such as UI/UX design, Python programming, public speaking, statistics, video editing, or foreign languages), but face barriers including expensive course fees, impersonal online tutorials, and lack of peer accountability. Concurrently, peers within the same college campus possess these skills but lack a direct, organized platform to share their expertise.

### Target Users
- **Mount Carmel College (MCC) students** across all academic departments (BCA, B.Sc Computer Science & Data Science, B.Com, BBA, BA Journalism, Psychology, Economics, and Life Sciences).
- Students seeking hands-on peer mentoring, mutual project collaboration, and practical upskilling.

### Project Objective
Provide an intuitive, student-focused, zero-cost web application where:
1. A student lists skills they can teach and skills they want to learn.
2. The platform identifies mutually complementary matches (e.g., Student A teaches Python and wants UI/UX; Student B teaches UI/UX and wants Python).
3. Students initiate, manage, and coordinate skill swap sessions seamlessly.

---

## ✨ What's in Skill Swap v1.1 (Advanced Feature Release)

| Area | Highlights |
|---|---|
| **Smart discovery** | Two-way match % (Sprint 5 algorithm) plus an *affinity* ranking that adds shared availability, shared interests, course and reputation; "why you match" reasons; category chips, course/year/day filters, two-way-only view, 6 sort modes, grid/list layouts, bookmarks, URL-shareable filters |
| **Swap requests** | Pick exactly which skills you offer and want, message templates, accept/decline, **sender can withdraw**, live status everywhere |
| **Real-time chat** | Private thread opened on accept; live messages, date separators, grouped bubbles, read receipts ("Seen"), unread badges, quick replies, emoji, **Shared Scratchpad & Code Snippets** |
| **Virtual Study Room** | Embedded **WebRTC Video & Audio Calling** with screen sharing for online sessions — study together without leaving the app |
| **Study sessions** | Propose time + campus venue or online link, confirm/decline/cancel, **both partners confirm completion** after it starts, month calendar view, **Google Calendar link and .ics export** |
| **Campus Study Circles** | Discover or host **peer group workshops** (e.g. Python Sprints, Figma Jam) with live RSVP tracking |
| **AI Study Planner** | Personalized 4-week learning roadmaps generated dynamically with one-click matching to available campus mentors |
| **Official Certificate** | Printable & downloadable **Mount Carmel College Peer Mentorship Certificate** with verified sessions and merit scores |
| **Reviews & reputation** | 1–5★ ratings with tags after completed sessions (one per participant), rating distribution on profiles, ratings feed matching and the leaderboard |
| **Gamification** | XP derived from verifiable data, 8 levels (Freshman → Campus Legend), 14 achievements (public & private), live leaderboard with podium, confetti on milestones |
| **Notifications** | Real-time notification centre, bell dropdown, live toasts, optional desktop alerts |
| **App experience** | Persistent sidebar shell, **Ctrl/⌘ + K command palette**, mobile bottom tab bar, light/dark themes, skeleton loaders, page transitions, offline banner |
| **PWA & offline** | Installable app (manifest + icons + service worker), Firestore IndexedDB offline cache shared across tabs |
| **Admin console** | Live analytics for allow-listed admins (activity, outcomes, courses, skill supply/demand), student directory, request audit, review moderation, campus announcements |
| **DevOps & Quality** | **GitHub Actions CI/CD pipeline**, 56 security-rules tests, 23 logic unit tests, 37 Sprint 6 regression assertions, local emulator with realistic seed data |


---

## 🛠️ Technology Stack

| Layer | Technology | Description |
|---|---|---|
| **Frontend Framework** | React 19 (JavaScript) | Single Page Application with route-level code splitting (`React.lazy`) |
| **Build Tool & Bundler** | Vite 6 | Rapid HMR; manual chunks for vendor, Firebase, motion and icons |
| **Styling & Design System** | Tailwind CSS 3.4 | MCC brand tokens (navy `brand`, `carmel` rose, `gold`), light/dark themes, shared component classes |
| **Motion** | Framer Motion 13 | Page transitions, animated tabs, modals, toasts, progress rings |
| **Icons & Visuals** | Lucide React + custom SVG | Tree-shaken icon set; gradient "aura" avatars (no photo storage needed) |
| **Routing & Navigation** | React Router DOM v7 | Persistent layout route, protected/admin guards, URL-synced filters |
| **Authentication & Session** | Firebase Authentication | Email/password restricted to `@mccblr.edu.in`, password reset, persistent sessions |
| **Database & Realtime** | Cloud Firestore | Live `onSnapshot` listeners, atomic batched writes, persistent multi-tab offline cache |
| **Security** | Firestore Security Rules | Schema validation + server-enforced state machines for every collection |
| **Testing** | Node test runner, `@firebase/rules-unit-testing`, Firebase Emulator Suite | Rules tests against the emulator, pure-logic unit tests, Sprint 6 regression script |
| **Offline / Install** | Web App Manifest + Service Worker | Installable PWA with offline app shell |
| **Configuration** | Vite Environment Variables | `.env` (live project), `.env.emulator` (local emulators) |

### Architecture at a glance

```
 React pages ──► AppDataContext (one live listener per collection, derived counts/XP/ratings)
     │                     │
     ▼                     ▼
 services/*  ──────►  Cloud Firestore  ◄── firestore.rules (validation + state machines)
 (firestore, chat,         │
  session, review,         ├─ users/{uid}
  notification,            ├─ swapRequests/{id}           pending → accepted | rejected | cancelled
  announcement, admin)     ├─ conversations/{swapId}      opened atomically on accept
                           │    └─ messages/{id}          immutable chat log
 utils/* (pure, unit       ├─ sessions/{id}               proposed → confirmed → completed
  tested): matching,       ├─ reviews/{sessionId_uid}     one per participant per completed session
  gamification, sessions,  ├─ notifications/{id}          recipient-only
  format, skillCatalog     ├─ announcements/{id}          admin-written
                           └─ admins/{uid}                allow-list managed in the console
```

---

## 🏃 Agile Sprint Log

### **Sprint 2 — Authentication**

#### 🎯 Sprint Goal
> *"Enable secure Mount Carmel College student authentication and protected access to Skill Swap."*

---

#### 👤 User Stories Completed

- **US01**: *As a Mount Carmel College student, I want to create an account so that I can use Skill Swap.*
  - Implemented in `RegisterPage.jsx` via `registerStudent()` using Firebase `createUserWithEmailAndPassword()`. Enforces `@mccblr.edu.in` domain restriction, validates courses, and initializes student profile metadata.
- **US02**: *As a registered student, I want to log in so that I can access my Skill Swap dashboard.*
  - Implemented in `LoginPage.jsx` via `loginStudent()` using Firebase `signInWithEmailAndPassword()`. Redirects students to `/dashboard` or returns them to the original requested page.
- **US03**: *As a user, I want to log out so that my account remains secure.*
  - Implemented in `Navbar.jsx` via `logoutStudent()` using Firebase `signOut()`. Clears active user session and redirects to `/login`.
- **US04**: *As a user, I want to reset my password if I forget it.*
  - Implemented in `LoginPage.jsx` via `resetStudentPassword()` using Firebase `sendPasswordResetEmail()` with email validation and user-friendly status feedback.

---

#### ✅ Acceptance Criteria Verification

| Requirement | Acceptance Criteria | Status | Verification Detail |
|---|---|---|---|
| **Registration** | Valid MCC email can create an account | **PASS** | Validated against `ALLOWED_EMAIL_DOMAIN` (`@mccblr.edu.in`) |
| **Registration** | Invalid email domain is rejected | **PASS** | Rejects non-MCC emails (e.g. `@gmail.com`, `@yahoo.com`) |
| **Registration** | Weak/invalid password is rejected | **PASS** | Validates minimum 6 characters; password strength gauge displayed |
| **Registration** | Password confirmation must match | **PASS** | Displays inline error if passwords mismatch |
| **Registration** | Successful registration creates a Firebase user | **PASS** | Invokes `createUserWithEmailAndPassword` + `updateProfile` |
| **Registration** | User is authenticated after successful registration | **PASS** | `onAuthStateChanged` receives user and navigates to `/dashboard` |
| **Login** | Valid credentials successfully log in | **PASS** | Authenticates through Firebase `signInWithEmailAndPassword` |
| **Login** | Invalid credentials show a friendly error | **PASS** | Mapped through `mapFirebaseAuthError` (no raw Firebase error codes exposed) |
| **Login** | Successful login redirects to dashboard | **PASS** | Redirects to `/dashboard` or preserved `location.state.from` |
| **Protected Routes** | Logged-out users cannot access authenticated pages | **PASS** | `ProtectedRoute` redirects to `/login` with target path preserved |
| **Protected Routes** | Logged-in users can access authenticated pages | **PASS** | Renders `/dashboard`, `/discover`, `/profile`, `/requests` |
| **Public Routes** | Login/register redirect authenticated users to dashboard | **PASS** | `PublicOnlyRoute` redirects authenticated users to `/dashboard` |
| **Logout** | User can log out | **PASS** | Real `signOut()` action in desktop & mobile navigation |
| **Logout** | Protected pages are inaccessible after logout | **PASS** | Session cleared; protected routes immediately route to `/login` |
| **Password Reset** | Valid email can trigger password reset | **PASS** | Dispatches `sendPasswordResetEmail` via modal |
| **Password Reset** | User receives appropriate success/error feedback | **PASS** | Clear success confirmation; does not leak account presence |

---

#### 🧪 Testing Performed

All 12 mandatory test cases were verified:
1. **Valid Registration**: Passed with valid MCC student email (`student@mccblr.edu.in`).
2. **Invalid Email**: Passed (malformed emails without `@` or username rejected with inline validation).
3. **Invalid MCC Domain**: Passed (`ananya@gmail.com` rejected with explicit message: *"Registration restricted to Mount Carmel College emails (@mccblr.edu.in)"*).
4. **Password Mismatch**: Passed (`pass1` vs `pass2` caught with inline validation error).
5. **Existing Email Registration**: Passed (Firebase code `auth/email-already-in-use` mapped to friendly message: *"An account with this Mount Carmel College email already exists. Please log in instead."*).
6. **Valid Login**: Passed (valid credentials set `currentUser` in `AuthContext` and navigate to `/dashboard`).
7. **Invalid Login**: Passed (`auth/invalid-credential` mapped to friendly message: *"Incorrect college email or password. Please verify your credentials and try again."*).
8. **Logout**: Passed (`signOut` clears `currentUser` and redirects to `/login`).
9. **Protected Route while Logged Out**: Passed (direct access to `/dashboard`, `/discover`, `/profile`, `/requests` redirects to `/login`).
10. **Protected Route while Logged In**: Passed (authenticated user accesses all pages without redirection).
11. **Password Reset**: Passed (validates email, calls `sendPasswordResetEmail`, displays confirmation dialog).
12. **Refresh Page while Logged In**: Passed (Firebase `onAuthStateChanged` hydrates session, `AuthLoadingScreen` prevents route flashing, profile metadata is restored).

---

### 🚀 Sprint 3 — Cloud Firestore Profiles & Skills Persistence

**Sprint Goal**: *"Persist student profiles and skill information using Cloud Firestore."*

#### 👤 User Stories Completed

- **US05: Student Profile Persistence**
  - *As a registered student,*
  - *I want my profile details (name, course, year, bio, availability) saved in Cloud Firestore,*
  - *So that my profile remains intact across sessions and device logins.*
  - **Acceptance Criteria**:
    - Profile data is saved in Firestore under the `users` collection using the Auth UID as document ID.
    - Updated profile details persist after browser refresh, logout, and subsequent login.
    - Protected against unauthorized profile modifications via Firestore Security Rules.

- **US06: Teaching Skills Management**
  - *As a student willing to share knowledge,*
  - *I want to add and remove skills I can teach from my profile,*
  - *So that other students can discover me for those skills.*
  - **Acceptance Criteria**:
    - Student can add one or more teaching skills to their profile.
    - Student can remove skills they no longer wish to teach.
    - Duplicate skills cannot be added (case-insensitive check). Empty strings and leading/trailing whitespace rejected.
    - Changes persist in Firestore in real time using atomic array operations (`arrayUnion`, `arrayRemove`).

- **US07: Learning Skills Management**
  - *As a student looking to learn,*
  - *I want to list skills I want to learn on my profile,*
  - *So that the platform can eventually match me with student teachers.*
  - **Acceptance Criteria**:
    - Student can add skills they want to learn.
    - Student can remove skills they no longer want to learn.
    - Duplicate skills cannot be added (case-insensitive check). Empty strings and whitespace trimmed.
    - Changes persist in Firestore in real time.

- **US08: Dynamic Dashboard Profile Completion**
  - *As a student viewing my dashboard,*
  - *I want to see my actual profile completion status and my current skills,*
  - *So that I know what information is missing before seeking skill swaps.*
  - **Acceptance Criteria**:
    - Dashboard displays real teaching and learning skills from Firestore.
    - Completion percentage dynamically updates based on actual profile completeness (Name 15%, Course 15%, Year 15%, Bio 15%, Teaching Skills 15%, Learning Goals 15%, Availability/Interests 10% = 100%).
    - Dashboard includes quick actions and a modal to add skills directly to Firestore with real-time UI updates.

---

#### 🗄️ Firestore Database Structure

Collection: `users`  
Document ID: `{uid}` (Firebase Authentication UID)

```json
{
  "uid": "string (Firebase Auth UID - immutable)",
  "fullName": "string (e.g. 'Ananya Sharma')",
  "email": "string (e.g. 'ananya.s@mccblr.edu.in' - immutable)",
  "course": "string (e.g. 'BCA (Bachelor of Computer Applications)')",
  "year": "string (e.g. '3rd Year (Sem 5-6)')",
  "bio": "string (e.g. 'Passionate about React and Web Development.')",
  "interests": ["string", "string"],
  "skillsToTeach": ["Python", "React.js", "Web Development"],
  "skillsToLearn": ["UI/UX Design", "Figma"],
  "availability": {
    "days": ["Monday", "Thursday"],
    "preferredTime": "4:30 PM - 6:00 PM (MCC Library)"
  },
  "createdAt": "timestamp (serverTimestamp - immutable)",
  "updatedAt": "timestamp (serverTimestamp)"
}
```

> **Security Note**: Passwords are **NEVER** stored in Cloud Firestore. All credentials are handled exclusively by Firebase Authentication.

---

#### 🛡️ Firestore Security Rules (`firestore.rules`)

Production-grade security rules have been generated in [`firestore.rules`](file:///d:/3rd%20year/5th%20sem/ASE/ass/skill%20swap/firestore.rules) and registered in [`firebase.json`](file:///d:/3rd%20year/5th%20sem/ASE/ass/skill%20swap/firebase.json):

1. **Default Deny**: `match /{document=**} { allow read, write: if false; }` prevents unauthorized access across unmapped collections.
2. **Authentication Required**: `allow read: if isAuthenticated();` prevents unauthenticated visitors from reading any student profiles, while enabling authenticated MCC students to discover peers.
3. **Owner-Scoped Document Creation**: `allow create: if isOwner(userId) && request.resource.data.uid == userId && isValidUser(request.resource.data) && request.resource.data.createdAt <= request.time;`.
4. **Locked Profile Updates**: `allow update: if isOwner(userId) && request.resource.data.uid == resource.data.uid && request.resource.data.email == resource.data.email && request.resource.data.createdAt == resource.data.createdAt && isValidUser(request.resource.data);`.
   - Prevents students from altering their account `uid` or `email`.
   - Validates string length and collection size bounds to protect against resource exhaustion / DoS attacks.
5. **Deletion Lockdown**: `allow delete: if false;` prevents accidental destruction of student accounts.

---

#### 📋 Instructions: Publishing Security Rules in Firebase Console

The rules file [`firestore.rules`](file:///d:/3rd%20year/5th%20sem/ASE/ass/skill%20swap/firestore.rules) has been generated in the project root. To apply these rules to your live Cloud Firestore database:

1. Open the [Firebase Console](https://console.firebase.google.com/) and select your Skill Swap project.
2. In the left sidebar, click **Build** > **Firestore Database**.
3. Click the **Rules** tab at the top.
4. Copy the entire contents of [`firestore.rules`](file:///d:/3rd%20year/5th%20sem/ASE/ass/skill%20swap/firestore.rules) from this project.
5. Paste the contents into the Firebase Console rules editor, replacing any default rules.
6. Click **Publish**.

> *Note*: Automated CLI deployment requires `firebase login`, which requires interactive browser authentication. Publishing via the Firebase Console web interface guarantees immediate activation.

---

### 🚀 Sprint 5 — Student Discovery & Skill Matching

**Sprint Goal**: *"Enable real-time discovery of registered Mount Carmel College students with search, dynamic skill filtering, deterministic reciprocal compatibility scoring, and dedicated profile viewing."*

#### 👤 User Stories Completed

- **US09: Live Student Discovery Listing**
  - *As a registered student,*
  - *I want to see other Mount Carmel College students on the `/discover` page,*
  - *So that I can explore peer mentors available on campus.*
  - **Acceptance Criteria**:
    - Discovers registered students by querying the Firestore `users` collection (`getStudentProfiles()`).
    - Excludes the currently logged-in student from the results using their Firebase Auth UID.
    - Displays clean, responsive student cards showing initials, name, course, year, bio snippet, skills they teach, and skills they want to learn.
    - Gracefully handles empty collections (`No students found yet.`) and network/permission errors with a retry button.

- **US10: Name & Skill Search**
  - *As a student with a specific goal in mind,*
  - *I want to search across student names and skills,*
  - *So that I can quickly find classmates who match my interests.*
  - **Acceptance Criteria**:
    - Search input filters in real-time across student full names, skills they can teach, and skills they want to learn.
    - Search is case-insensitive and trims whitespace.
    - Shows an active filter tag with a reset button.
    - Displays friendly empty state (`No matching students found.`) when query yields zero results.

- **US11: Dynamic Teaching Skill Filter**
  - *As a student wanting to learn a specific skill,*
  - *I want to filter students by what they can teach using a dropdown,*
  - *So that I can focus only on relevant mentors.*
  - **Acceptance Criteria**:
    - Filter dropdown is dynamically populated from teaching skills present across loaded student profiles (never hardcoded).
    - Selecting a skill filters results to students who can teach that skill.
    - Includes `All Skills` option to clear the filter.

- **US12: Deterministic Reciprocal Match Scoring**
  - *As a student seeking mutually beneficial exchanges,*
  - *I want to see a compatibility percentage on each student card,*
  - *So that the most promising two-way skill matches appear first.*
  - **Acceptance Criteria**:
    - +50% if the other student can teach a skill I want to learn.
    - +50% if I can teach a skill the other student wants to learn.
    - Maximum score: 100% (Two-way reciprocal match). One-way overlap: 50%. No overlap: 0%.
    - Students are ranked with the highest match score first, then alphabetically by name.
    - Matching skills are highlighted with distinct badges on student cards and profile views.

- **US13: Dedicated Student Profile View**
  - *As a student considering a skill exchange,*
  - *I want to view a peer student's full profile on a dedicated page (`/student/:uid`),*
  - *So that I can review their academic background, bio, full skill lists, interests, and availability.*
  - **Acceptance Criteria**:
    - Accessible via `/student/:uid` with a clear "View Profile" button on cards.
    - Displays full details: Name, course, year, bio, teaching skills, learning goals, interests, and campus availability.
    - Displays reciprocal compatibility breakdown explaining why the match is strong.
    - Read-only: Viewers cannot edit another student's profile.
    - Never exposes passwords, email authentication credentials, or private metadata.
    - Includes a convenient `Back to Discover` navigation button.

---

#### 🧪 Testing Performed for Sprint 5

1. **Firestore Query Verification**: `getStudentProfiles(currentUser.uid)` fetches all documents from `users` collection and filters out current user.
2. **Current User Exclusion**: Verified that the logged-in student never appears in their own `/discover` search results.
3. **Deterministic Match Scoring**:
   - Two-way match: Student A teaches Python/learns UI/UX; Student B teaches UI/UX/learns Python → verified score = `100% Match`.
   - One-way match: Student A teaches Python/learns UI/UX; Student C teaches UI/UX/learns French → verified score = `50% Match`.
   - Zero overlap: Student A teaches Python/learns UI/UX; Student D teaches Java/learns French → verified score = `0% Match`.
4. **Dynamic Skill Filter Extraction**: Verified `extractUniqueTeachingSkills` extracts distinct, alphabetized skills across students.
5. **Combined Search & Filter**: Verified searching by student name or skill while filtering by category properly intersects criteria.
6. **Student Profile Route**: Verified `/student/:uid` displays complete peer information, shows match breakdown, and preserves browser back navigation.
7. **Production Build**: Verified Vite build succeeds with `0 errors`.

---

### 🚀 Sprint 6 — Skill Swap Requests

#### 🎯 Goal
Enable Mount Carmel College students to propose, review, accept, or decline peer-to-peer Skill Swap requests backed by persistent Cloud Firestore storage and strict security rules.

#### 📋 Sprint 6 User Stories Completed

- **US14: Proposing a Skill Swap Request**
  - *As an authenticated student viewing a classmate's profile (`/student/:uid`),*
  - *I want to send them a Skill Swap request with my offered skills, requested skills, and an optional personal note,*
  - *So that we can coordinate an academic skill exchange on campus.*
  - **Acceptance Criteria**:
    - "Send Swap Request" button displayed prominently on `/student/:uid` (hidden on own profile).
    - Opens a clean, responsive modal displaying reciprocal skills (What you will teach vs What you will learn).
    - Includes optional personal message input (up to 1,000 characters with live character counter).
    - Prevents self-requests (`senderId !== receiverId`).
    - Prevents duplicate pending requests in either direction between two students.
    - Shows live request status badges on the profile: `Swap Request Pending`, `Swap Accepted!`, `Previous Proposal Declined` (with option to propose a new swap).

- **US15: Reviewing & Managing Swap Requests**
  - *As a student with active peer learning proposals,*
  - *I want to see all incoming and sent swap requests on the `/requests` page and accept or decline incoming ones,*
  - *So that I can decide which skill exchanges to pursue.*
  - **Acceptance Criteria**:
    - `/requests` connects to live Cloud Firestore data.
    - Two clear tabs: **Incoming Requests** (`receiverId == auth.uid`) and **Sent Requests** (`senderId == auth.uid`).
    - Filterable by status: `all`, `pending`, `accepted`, `rejected`.
    - Live pending count badges on tabs, dashboard, and top navigation bar.
    - Recipient can **Accept Swap** (updates status to `accepted`) or **Decline** (updates status to `rejected`).
    - Sender can track proposal status (`pending`, `accepted`, `rejected`) in real-time.
    - Clean empty states and loading/error states with retry capability.

- **US16: Cloud Firestore `swapRequests` Collection & Security Rules**
  - *As a system,*
  - *I want to store swap requests securely in Cloud Firestore with granular access rules,*
  - *So that only participating students can read or update their requests and data cannot be tampered with.*
  - **Acceptance Criteria**:
    - Collection: `swapRequests/{requestId}`
    - Document schema: `senderId`, `senderName`, `receiverId`, `receiverName`, `senderSkillsToTeach`, `senderSkillsToLearn`, `receiverSkillsToTeach`, `receiverSkillsToLearn`, `message`, `status`, `createdAt`, `updatedAt`.
    - Read rules: Only sender or receiver (`request.auth.uid == senderId || request.auth.uid == receiverId`).
    - Create rules: Authenticated, `senderId == auth.uid`, `senderId != receiverId`, initial `status == 'pending'`.
    - Update rules: Only receiver can update (`request.auth.uid == receiverId`), status must currently be `pending`, new status must be `accepted` or `rejected`, all proposal fields are immutable.
    - Delete rules: Denied (`allow delete: if false;`).

---

#### 🧪 Testing Performed for Sprint 6

1. **Self-Request Prevention**: Validated that `createSwapRequest` rejects requests where `senderId === receiverId`.
2. **Missing Field Validation**: Validated that requests without `senderId` or `receiverId` are blocked.
3. **Duplicate Request Prevention**: Verified `hasPendingSwapRequest` queries both directions (`A -> B` and `B -> A`) to prevent duplicate pending proposals.
4. **Receiver-Only Status Transitions**: Verified that only the recipient can accept or reject, and senders or third-party students cannot modify request status.
5. **Finalized Request Immutability**: Verified that once a request is `accepted` or `rejected`, further status changes are rejected.
6. **Live Request UI**: Verified `/requests` incoming/sent tabs, status filters, accept/decline actions, and live badge counters.
7. **Security Rules Authoring**: Formally authored and verified in `firestore.rules` via subagent `firestore-rules-author`.
8. **Automated Test Script**: Verified `test-sprint6-requests.mjs` passes all 37 test assertions.
9. **Production Build**: Verified `npm run build` succeeds with 0 errors in 3.25s.

---

#### ✅ Sprints 7–8 and the Deferred Work
**Sprint 7 (Admin Governance)** and **Sprint 8 (Inspo UI Overhaul — Mount Carmel collegiate palette and dark mode)** are documented in the project report. The items previously deferred (sessions, notifications & ratings, offline/PWA, polish & hardening) were delivered as **Sprints 9–12** below.

---

### 🚀 Sprint 9 — Real-time Collaboration: Chat & Session Scheduling

#### 🎯 Sprint Goal
> *"Turn accepted swaps into real collaboration: a private real-time chat for every partnership and a complete study-session scheduling workflow."*

#### 👤 User Stories Completed

- **US17: Precise Swap Proposals**
  - *As a student proposing a swap, I want to choose exactly which of my skills I'll teach and which of theirs I want to learn, so that the proposal is clear.*
  - **Acceptance Criteria**: proposal dialog pre-selects overlapping skills; chosen skills saved as `offeredSkills` / `requestedSkills` (≤ 10 each, validated by rules); three one-click message templates; 1,000-character counter.
- **US18: Withdraw a Pending Request**
  - *As a sender, I want to withdraw a request I no longer need.*
  - **Acceptance Criteria**: only the sender can move `pending → cancelled`; only `status`/`updatedAt` may change (rules use `diff().affectedKeys()`); the receiver is notified.
- **US19: Private Real-time Chat**
  - *As swap partners, we want a private chat that opens when the swap is accepted.*
  - **Acceptance Criteria**: accepting updates the request **and** creates `conversations/{swapId}` in one atomic batch (rules verify with `getAfter()` that the swap is accepted and the participants match); messages are live (`onSnapshot`), immutable, limited to 2,000 characters and readable only by the two participants; per-user read receipts drive "Seen" and unread badges; swaps accepted before chat existed open their thread lazily.
- **US20: Propose & Manage Study Sessions**
  - *As a swap partner, I want to propose a time and campus venue (or online link) for a session and have my partner confirm it.*
  - **Acceptance Criteria**: sessions only between partners of an accepted swap; 15–480 minute duration; state machine enforced server-side — `proposed → confirmed | declined` (invitee), `proposed → cancelled` (proposer), `confirmed → cancelled` (either, recorded in `cancelledBy`), `confirmed → completed` **only after the start time and only when both partners have pressed “Mark complete”** — the first press records them in `completedBy` (shown as 1/2), the second completes the session; time and venue cannot be edited after creation.
- **US21: Calendar Integration**
  - *As a student, I want to see sessions on a calendar and add them to my own calendar app.*
  - **Acceptance Criteria**: list view grouped into *Needs your response / Ready to complete / Upcoming / Waiting on partner / History*; Monday-first month calendar with status colours; Google Calendar deep link and RFC 5545 `.ics` download with a 30-minute reminder.

#### 🗄️ New Collections
`conversations/{swapRequestId}` (+ `messages/{id}` subcollection) and `sessions/{sessionId}` — see the architecture diagram above and the annotated `firestore.rules`.

#### 🧪 Testing Performed for Sprint 9
1. **Rules (automated)**: atomic accept-and-open-chat batch succeeds; chat cannot be opened for a pending swap or by outsiders; outsiders cannot read/write messages; senders cannot impersonate partners; only own read receipt can change; messages immutable; sessions require an accepted swap; only the invitee confirms; cancelling records the canceller; completing before start time is rejected; rescheduling by editing time is rejected.
2. **Logic (automated)**: session bucketing, start-time check, `.ics` structure (DTSTART/DTEND/VALARM, CRLF), Google Calendar URL, month grid, default proposal time.
3. **End-to-end (emulator, manual)**: accepted a request → chat thread appeared instantly with partner; sent a message → inbox preview and tick updated live; opened an unread thread → unread badge cleared; marked an in-progress session complete as one partner → “1/2 · waiting for partner” and the partner was notified; signed in as the partner and approved → session completed, review unlocked, stats updated live.

---

### 🚀 Sprint 10 — Reputation, Notifications & Gamification

#### 🎯 Sprint Goal
> *"Reward great mentoring: peer reviews, a live notification centre, and an XP/level/badge system that keeps students coming back."*

#### 👤 User Stories Completed

- **US22: Rate My Session Partner**
  - **Acceptance Criteria**: available only for `completed` sessions the reviewer took part in; review id is `<sessionId>_<reviewerUid>` so each participant reviews once; 1–5 stars (integer), ≤ 5 tags, ≤ 1,000-char comment; reviews are public and immutable (admins may delete for moderation); profiles show average, count and star distribution.
- **US23: Real-time Notifications**
  - **Acceptance Criteria**: notifications for requests, accept/decline/withdraw, session proposals/confirmations/cancellations/completions and reviews; bell with unread pulse, dropdown and full page (mark read/unread, delete, clear read); new notifications pop live toasts; optional desktop alerts; rules ensure only the recipient reads/updates, the actor cannot be spoofed, and links must be in-app paths (anti-phishing).
- **US24: XP, Levels & Achievements**
  - **Acceptance Criteria**: XP is **derived** (never stored) from profile completion, skills, reviews received (60 XP ± 15 per star from 3★) and reviews written (25 XP) — so it can't be edited by students; 8 levels; 14 achievements in bronze/silver/gold, public ones shown on profiles; unlocking a badge triggers confetti and a toast.
- **US25: Campus Leaderboard**
  - **Acceptance Criteria**: ranks all students by XP (ties by rating), podium for the top 3, "your standing" with XP needed to overtake the next student, course filter and search.
- **US26: Smart Picks & Advanced Discovery**
  - **Acceptance Criteria**: dashboard recommends students you aren't already swapping with, ranked by affinity with human-readable reasons; Discover adds category, course, year, day, match-type filters, sort modes, grid/list views and bookmarks (`savedStudents`).

#### 🧪 Testing Performed for Sprint 10
1. **Rules (automated)**: review only after completion; one review per session; no self-reviews or 6★; outsiders cannot review; reviews immutable but admin-deletable; notification actor spoofing and external links rejected; recipient-only read/update/delete.
2. **Logic (automated)**: XP totals and caps, level boundaries/progress, rating aggregation, leaderboard ordering, achievement unlocking and public filtering, affinity bounds, match reasons, advanced filters.
3. **End-to-end (emulator, manual)**: posted a 5★ review → "Feedback Hero" badge unlocked with confetti, XP rose 300 → 325 in the sidebar, partner's leaderboard XP updated live (360) and "36 XP to overtake" recalculated correctly.

---

### 🚀 Sprint 11 — Offline Support, PWA & Performance

#### 🎯 Sprint Goal
> *"Make Skill Swap feel like a native app: installable, resilient offline and fast to load."*

#### 👤 User Stories Completed

- **US27: Installable App** — Web App Manifest (name, theme colours, shortcuts to Discover/Messages/Sessions), 192/512 and maskable icons, Apple touch icon; service worker caches the app shell (network-first navigations, cache-first hashed assets) in production builds only.
- **US28: Offline Persistence** — Firestore `persistentLocalCache` with a multi-tab manager keeps data readable offline and queues writes until reconnection; an offline banner explains the state.
- **US29: Performance Budget** — route-level code splitting and manual chunks. Production build: app code **193 kB (51 kB gzip)**, React vendor 263 kB (83 kB gzip), Firebase SDK 576 kB (138 kB gzip), motion 132 kB (44 kB gzip); each page is a separate 4–26 kB chunk. Icons are imported individually (never `import *`) to keep Lucide tree-shaken.

#### 🧪 Testing Performed for Sprint 11
1. `npm run build` succeeds with no warnings above the configured chunk limit.
2. Manifest and icons served from `/public`; service worker registers only when `import.meta.env.PROD`.
3. Responsive audit: every authenticated route measured at 375 px width has **no horizontal overflow** (fixed a grid `min-width:auto` overflow found during the audit).

---

### 🚀 Sprint 12 — Experience Polish, Admin Console, Security Hardening & Release

#### 🎯 Sprint Goal
> *"Demonstration-ready v1.0: a polished app shell, an honest admin console, hardened security and a repeatable demo environment."*

#### 👤 User Stories Completed

- **US30: App Shell & Navigation** — persistent sidebar with live badges and level card, top bar with search, notification bell, theme toggle and account menu; **Ctrl/⌘ + K** command palette (pages, actions, students by name or skill); mobile bottom tab bar and drawer; toasts, skeletons, empty states, page transitions; reduced-motion respected.
- **US31: Live Admin Console** — upgrades the Sprint 7 admin dashboard to real data. Administrators are a Firebase account listed in `admins/{uid}`. They get live analytics (requests per day, outcomes, students by course, most offered vs most wanted skills, top contributors), a student directory, a read-only request audit, review moderation and campus announcements shown on every dashboard. Admins **cannot** read private chats. The legacy password-only demo admin still works but is clearly labelled *Demo data* and keeps overrides in the browser.
- **US32: Security Hardening** — rules for every new collection with strict schemas and state machines; update rules restricted with `diff().affectedKeys()`; `admin@` addresses reserved (cannot register as students, never get a student profile); demo profiles are labelled and cannot receive requests; profile links must be `http(s)`.
- **US33: Demo & Test Environment** — `npm run emulators` + `npm run seed` builds a realistic local campus (11 students, swaps in every state, chats, sessions, reviews, notifications, an announcement and an admin) without touching the live project; `npm run dev:emu` runs the app against it.

#### 🧪 Testing Performed for Sprint 12
| Suite | Command | Result |
|---|---|---|
| Security rules (emulator) | `npm run test:rules` | **56 / 56 passed** |
| Business logic | `npm test` | **23 / 23 passed** |
| Sprint 6 regression | `npm test` | **37 / 37 passed** |
| Production build | `npm run build` | ✅ 0 errors |

Manual end-to-end checklist on the emulator (all passed): register a new student → empty-state dashboard; edit profile & avatar; add skills with proficiency levels; Discover filters and search; command-palette skill search; send, withdraw, accept and decline requests; chat with read receipts; propose, confirm, complete and review a session; badge unlock; leaderboard update; admin live analytics and publishing an announcement; light and dark themes; 375 px mobile layout.

#### ⚠️ Known Limitations (documented for assessment)
- Notifications and XP are computed client-side. Rules prevent spoofing, but rate-limiting notification spam or pre-aggregating leaderboards at large scale would need Cloud Functions (not available on the free Spark plan).
- Chat threads load the latest 300 messages.
- The password-only demo admin is for classroom demos only; real administration uses the `admins` allow-list.

---

## ⚙️ Required Firebase Setup

To connect live Firebase Authentication to your own Firebase project:

### Step 1: Create a Firebase Project
1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it (e.g. `skill-swap-mcc`).
3. Click **Continue** (Google Analytics is optional for this mini-project).

### Step 2: Enable Email/Password Authentication
1. In your Firebase Console, navigate to **Build** > **Authentication**.
2. Click **Get started**.
3. Under the **Sign-in method** tab, click **Email/Password**.
4. Toggle **Enable** for Email/Password (leave Email link disabled).
5. Click **Save**.

### Step 3: Register a Web App & Copy Configuration
1. In Project Overview, click the **Web icon (`</>`)** to add a web application.
2. Register app name: `Skill Swap Web`.
3. Copy the `firebaseConfig` keys provided.

### Step 4: Configure Local `.env` File
In your project root, open or create `.env` and paste your actual credentials:
```env
VITE_FIREBASE_API_KEY=AIzaSy...YourActualApiKey
VITE_FIREBASE_AUTH_DOMAIN=skill-swap-mcc.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=skill-swap-mcc
VITE_FIREBASE_STORAGE_BUCKET=skill-swap-mcc.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

> **Security Note**: Never commit `.env` to Git. The `.gitignore` file already excludes `.env`.

### Step 5: Publish the Sprint 9–12 Security Rules ⚠️
The rules now cover `conversations`, `messages`, `sessions`, `reviews`, `notifications`, `announcements` and `admins`. **Republish them** using the Sprint 3 instructions above (Firestore Database → Rules → paste `firestore.rules` → Publish), or with the CLI:
```bash
npx firebase-tools@15.31.0 deploy --only firestore:rules
```
No composite indexes are required — every query uses single-field indexes Firestore creates automatically.

### Step 6: Create an Administrator (optional)
1. **Authentication → Users → Add user**: `admin@mccblr.edu.in` with a strong password (students can't register `admin@` addresses).
2. Copy the new user's **User UID**.
3. **Firestore Database → Start collection** `admins` → Document ID = that UID → add a field `role` = `admin`.
4. Sign in at `/admin/login` with that account to get live analytics, review moderation and announcements.

### Step 7: Deploy to Firebase Hosting (optional)
```bash
npm run build
npx firebase-tools@15.31.0 deploy --only hosting,firestore:rules
```
`firebase.json` already rewrites all routes to `index.html` and serves `sw.js` uncached.

---

## 🚀 Running the Project

### Installation
```bash
npm install
```

### Development Mode (live Firebase project from `.env`)
```bash
npm run dev
```

### Local Demo Mode (Firebase Emulator Suite — recommended for presentations)
Runs Auth + Firestore on your machine with realistic data; nothing touches the live project. Requires **Java 21+** (Android Studio's bundled JBR works).

**Windows shortcut:** double-click `start-demo.bat` — it starts the emulators, loads the demo data, runs the app and opens the browser. Or run the steps manually:

```bash
npm run emulators
```
In a second terminal, load the demo campus and start the app against it:
```bash
npm run seed
```
```bash
npm run dev:emu
```
Demo accounts (password `skillswap123`): `ananya.sharma@mccblr.edu.in` (richest activity), `pooja.hegde@…`, `rhea.fernandes@…`, `diya.krishnan@…` and more. Admin: `admin@mccblr.edu.in` / `admin12345`. In emulator mode the login page shows a *Demo mode accounts* panel (database status + one-click sign-in), and the profile menu has *Switch demo account* for showing both sides of a swap. Emulator UI: http://127.0.0.1:4000. Reset everything with `npm run seed -- --reset`.

**Demo time skip:** "Session complete" only unlocks once a session's start time has passed, and students can't edit that time (security rules). In emulator mode each upcoming confirmed session shows a **Skip to start · DEMO** button, which moves the start time to just now using the emulator's admin token, so the two-party completion flow can be shown without waiting. The live project rejects that token and the button is hidden outside demo mode.

> **Windows + Android Studio Java tip:** if the Firestore emulator exits with *"Unable to establish loopback connection"*, add Java to `PATH` and point its Unix-socket temp dir at a short folder before `npm run emulators`, e.g. in PowerShell:
> `$env:PATH = "C:\Program Files\Android\Android Studio\jbr\bin;$env:PATH"; $env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=C:\temp"`

### Automated Tests
```bash
npm test
```
Runs the 23 business-logic unit tests and the 37-assertion Sprint 6 regression script.
```bash
npm run test:rules
```
Starts a throwaway Firestore emulator and runs the 56 security-rules tests (needs Java, as above). If `npm run emulators` is already running, use `node --test tests/rules.test.mjs` instead.

### Production Build
```bash
npm run build
```
```bash
npm run preview
```
The production build registers the service worker, so the app can be installed and its shell works offline.

---

## 📁 Project Structure

```
src/
  App.jsx                 routes (persistent shell + lazy pages)
  context/                Auth, Theme, Toast, AppData (shared live listeners)
  layouts/                AppShell (sidebar, top bar, tab bar), public layout
  pages/                  Dashboard, Discover, StudentProfile, Requests, Messages,
                          Sessions, Leaderboard, Achievements, Notifications,
                          Profile, Admin, Landing, Login, Register
  components/
    ui/                   Avatar, Modal, primitives (tabs, rings, chips…), menus
    features/             StudentCard, SwapRequestModal, ScheduleSessionModal,
                          SessionCard, ReviewModal
    shell/                CommandPalette, NotificationItem
    admin/                accessible charts
    landing/              marketing sections incl. PlatformTour
  services/               firebase, firestore (users/requests), chat, sessions,
                          reviews, notifications, announcements, admin, auth
  utils/                  pure logic: matching, gamification, sessions, format,
                          skillCatalog, profile, avatars, chat
tests/                    rules.test.mjs, logic.test.mjs
scripts/seed-emulator.mjs demo data for the local emulator
public/                   manifest, service worker, icons
firestore.rules           security rules for every collection
```

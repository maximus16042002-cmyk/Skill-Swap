# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary Users:** Actively enrolled undergraduate and postgraduate students at Mount Carmel College (`@mccblr.edu.in`) seeking to teach skills they know and learn new skills from classmates without financial cost.
- **Secondary Users:** Campus administrators (`admin@mccblr.edu.in`) who monitor platform health, audit swap activity, and publish campus-wide announcements.

## Product Purpose

Skill Swap enables trusted, peer-to-peer skill exchange within a verified college campus community. Success means a student can register with their college email, verify ownership, discover compatible peers, propose a swap, coordinate via chat, complete a study session, and leave a verified review.

## Positioning

Unlike generic freelancing marketplaces or open public forums, Skill Swap is strictly scoped to a single verified campus (`@mccblr.edu.in`), pairs students via two-way skill complementarity, and enforces server-side state machines for swaps, chats, sessions, and reviews.

## Operating Context

- Desktop and mobile web browsers on campus Wi-Fi or mobile data.
- High-trust academic workflows: email verification, peer discovery, swap proposals, real-time messaging, calendar scheduling (`.ics` / Google Calendar), and verified peer reviews.

## Capabilities and Constraints

- React 19 + Vite 6 + Tailwind CSS + React Router 7 + Firebase Auth + Cloud Firestore + Firebase Hosting.
- Strict `@mccblr.edu.in` domain and `email_verified == true` enforcement in Firestore Security Rules.
- No payment processing; all exchanges are peer-to-peer non-monetary skill swaps.

## Brand Commitments

- **Name:** Skill Swap (Mount Carmel College Peer Skill Exchange).
- **Identity Values:** Trust, learning, collaboration, student identity, community, simplicity, approachability.

## Product Principles

1. **Campus Trust First:** Every student identity is verified via `@mccblr.edu.in` before participating.
2. **Reciprocal Exchange:** Highlight mutual two-way skill matches over one-way transactions.
3. **Calm Operational Clarity:** App views prioritize scanability, clear status badges, and unambiguous next actions.
4. **Accessible by Default:** WCAG 2.1 AA contrast, keyboard navigation, and reduced-motion support.

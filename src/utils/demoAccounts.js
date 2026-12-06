/**
 * Demo accounts created by scripts/seed-emulator.mjs. They exist ONLY in the
 * local Firebase Emulator (npm run dev:emu), never on the live project, so the
 * shared demo password is not a secret.
 */
export const DEMO_PASSWORD = 'skillswap123';
export const DEMO_ADMIN = { email: 'admin@mountcarmeluniversity.edu.in', password: 'admin12345' };

export const DEMO_ACCOUNTS = [
  { name: 'Ananya Sharma', email: 'ananya.sharma@mountcarmeluniversity.edu.in', avatar: 'carmel', hint: 'Best for demos — requests, chats & sessions waiting' },
  { name: 'Ishita Rao', email: 'ishita.rao@mountcarmeluniversity.edu.in', avatar: 'ocean', hint: 'Ananya’s partner — confirm session completion' },
  { name: 'Pooja Hegde', email: 'pooja.hegde@mountcarmeluniversity.edu.in', avatar: 'aurora', hint: '#1 on the leaderboard' },
  { name: 'Rhea Fernandes', email: 'rhea.fernandes@mountcarmeluniversity.edu.in', avatar: 'rose', hint: 'Proposed a session to Ananya' },
  { name: 'Diya Krishnan', email: 'diya.krishnan@mountcarmeluniversity.edu.in', avatar: 'lagoon', hint: 'Sent Ananya a swap request' },
];

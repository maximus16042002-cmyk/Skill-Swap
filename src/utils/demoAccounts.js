/**
 * Demo accounts created by scripts/seed-emulator.mjs. They exist ONLY in the
 * local Firebase Emulator (npm run dev:emu), never on the live project, so the
 * shared demo password is not a secret.
 */
export const DEMO_PASSWORD = 'skillswap123';
export const DEMO_ADMIN = { email: 'admin@mountcarmeluniversity.edu.in', password: 'admin12345' };

export const DEMO_ACCOUNTS = [
  { name: 'Ananya Sharma', email: 'ananya.sharma@mountcarmeluniversity.edu.in', avatar: 'carmel', hint: 'Start here. Has requests, chats and sessions waiting' },
  { name: 'Ishita Rao', email: 'ishita.rao@mountcarmeluniversity.edu.in', avatar: 'ocean', hint: 'Swapping with Ananya, with a session to mark as done' },
  { name: 'Pooja Hegde', email: 'pooja.hegde@mountcarmeluniversity.edu.in', avatar: 'aurora', hint: 'First on the leaderboard' },
  { name: 'Rhea Fernandes', email: 'rhea.fernandes@mountcarmeluniversity.edu.in', avatar: 'rose', hint: 'Suggested a session to Ananya' },
  { name: 'Diya Krishnan', email: 'diya.krishnan@mountcarmeluniversity.edu.in', avatar: 'lagoon', hint: 'Asked Ananya to swap' },
];

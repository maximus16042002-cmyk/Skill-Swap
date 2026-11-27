/**
 * Skill Swap - Demo "time skip" (local emulator only)
 *
 * Students can't change a session's start time (firestore.rules blocks it), and
 * "Session complete" only unlocks once the server clock passes scheduledAt. For a
 * live demo that means waiting for the real time to arrive, so this helper moves
 * a session's start to "just now" using the Firestore emulator's admin token.
 *
 * `Bearer owner` is honoured by the local emulator only. The live Firebase
 * project rejects it, and the UI hides the button outside emulator mode.
 */

import { app, usingEmulators } from './firebase.js';

const FIRESTORE_EMULATOR = 'http://127.0.0.1:8080';

export const canSkipTime = usingEmulators;

/**
 * Moves a session's start time to two minutes ago so it counts as started.
 * Listeners update in real time for both students.
 */
export const skipSessionToStart = async (sessionId) => {
  if (!usingEmulators) throw new Error('Time skip only works in local demo mode.');
  if (!sessionId) throw new Error('Missing session.');

  const projectId = app?.options?.projectId;
  const params = new URLSearchParams();
  params.append('updateMask.fieldPaths', 'scheduledAt');
  params.append('updateMask.fieldPaths', 'updatedAt');
  params.append('currentDocument.exists', 'true');
  const url = `${FIRESTORE_EMULATOR}/v1/projects/${projectId}/databases/(default)/documents/sessions/${encodeURIComponent(sessionId)}?${params}`;

  const now = Date.now();
  let res;
  try {
    res = await fetch(url, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          scheduledAt: { timestampValue: new Date(now - 2 * 60000).toISOString() },
          updatedAt: { timestampValue: new Date(now).toISOString() },
        },
      }),
    });
  } catch (err) {
    throw new Error('Can’t reach the local demo database. Is start-demo.bat still running?');
  }
  if (!res.ok) throw new Error(`Time skip failed (${res.status}).`);
};

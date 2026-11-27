/**
 * Skill Swap - Chat helpers (pure)
 */
import { toMillis } from './format.js';

/**
 * A conversation is unread when the partner wrote after my last read receipt.
 */
export const isConversationUnread = (conversation, myUid) => {
  if (!conversation?.lastMessage || conversation.lastSenderId === myUid) return false;
  const lastAt = toMillis(conversation.lastMessageAt);
  const readAt = toMillis(conversation.lastReadAt?.[myUid]);
  return lastAt > readAt;
};

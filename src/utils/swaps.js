/**
 * The same swap request, seen from where you stand: who the other person is,
 * what they teach you (`get`) and what you teach them (`give`).
 */
export const swapFromMySide = (request, uid) => {
  const incoming = request.receiverId === uid;
  // Older requests have no chosen skills, so fall back to everything they teach.
  const sender = request.offeredSkills?.length ? request.offeredSkills : request.senderSkillsToTeach || [];
  const receiver = request.requestedSkills?.length ? request.requestedSkills : request.receiverSkillsToTeach || [];
  return incoming
    ? { incoming, id: request.senderId, name: request.senderName, course: request.senderCourse, get: sender, give: receiver }
    : { incoming, id: request.receiverId, name: request.receiverName, course: request.receiverCourse, get: receiver, give: sender };
};

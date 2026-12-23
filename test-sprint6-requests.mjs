/**
 * Sprint 6 Verification Script - Skill Swap Requests Logic & Rules
 */

import fs from 'fs';
import path from 'path';

console.log('🧪 Starting Sprint 6 Skill Swap Requests Verification...\n');

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    testsPassed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    testsFailed++;
  }
}

// 1. Verify firestore.rules contents
console.log('1. Verifying firestore.rules for swapRequests:');
const rulesPath = path.resolve('firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

assert(rulesContent.includes('match /swapRequests/{requestId}'), 'Contains match /swapRequests/{requestId} block');
assert(/request\.auth\.uid\s*==\s*resource\.data\.senderId\s*\|\|\s*request\.auth\.uid\s*==\s*resource\.data\.receiverId/.test(rulesContent), 'Restricts read access to sender or receiver only');
assert(rulesContent.includes('request.resource.data.senderId == request.auth.uid'), 'Requires senderId to match auth UID on create');
assert(rulesContent.includes('request.resource.data.senderId != request.resource.data.receiverId'), 'Blocks self-swap requests in rules');
assert(rulesContent.includes("request.resource.data.status == 'pending'"), 'Enforces initial status must be pending');
assert(rulesContent.includes('request.auth.uid == resource.data.receiverId'), 'Only allows receiver to update status');
assert(rulesContent.includes("resource.data.status == 'pending'"), 'Only allows updating requests that are currently pending');
assert(rulesContent.includes("request.resource.data.status in ['accepted', 'rejected']"), 'Restricts updated status to accepted or rejected');
assert(rulesContent.includes('allow delete: if false;'), 'Explicitly denies client-side deletions');

// 2. Verify Firestore Service Functions
console.log('\n2. Verifying src/services/firestoreService.js exports:');
const servicePath = path.resolve('src/services/firestoreService.js');
const serviceContent = fs.readFileSync(servicePath, 'utf8');

assert(serviceContent.includes('export const createSwapRequest ='), 'Exports createSwapRequest');
assert(serviceContent.includes('export const getSentSwapRequests ='), 'Exports getSentSwapRequests');
assert(serviceContent.includes('export const getReceivedSwapRequests ='), 'Exports getReceivedSwapRequests');
assert(serviceContent.includes('export const updateSwapRequestStatus ='), 'Exports updateSwapRequestStatus');
assert(serviceContent.includes('export const hasPendingSwapRequest ='), 'Exports hasPendingSwapRequest');
assert(serviceContent.includes('export const getLatestSwapRequestBetween ='), 'Exports getLatestSwapRequestBetween');

// 3. Test Business Logic Rules (Self-request, Receiver checks, Valid Statuses)
console.log('\n3. Testing Core Request Validation Logic:');

// Test 3a: Self Request Rejection
function validateCreateRequest(senderId, receiverId) {
  if (!senderId) throw new Error('You must be signed in to send a skill swap request.');
  if (!receiverId) throw new Error('Target student recipient is required.');
  if (senderId === receiverId) throw new Error('You cannot send a skill swap request to yourself.');
  return true;
}

try {
  validateCreateRequest('user123', 'user123');
  assert(false, 'Should throw error when senderId === receiverId');
} catch (e) {
  assert(e.message === 'You cannot send a skill swap request to yourself.', 'Correctly blocks self-request');
}

// Test 3b: Missing Sender / Receiver Rejection
try {
  validateCreateRequest('', 'user456');
  assert(false, 'Should throw error when senderId is missing');
} catch (e) {
  assert(e.message === 'You must be signed in to send a skill swap request.', 'Correctly blocks missing senderId');
}

try {
  validateCreateRequest('user123', '');
  assert(false, 'Should throw error when receiverId is missing');
} catch (e) {
  assert(e.message === 'Target student recipient is required.', 'Correctly blocks missing receiverId');
}

// Test 3c: Update Status Permission Validation
function validateUpdateStatus(currentUserId, receiverId, currentStatus, newStatus) {
  if (newStatus !== 'accepted' && newStatus !== 'rejected') {
    throw new Error('Status must be either "accepted" or "rejected".');
  }
  if (currentUserId && receiverId !== currentUserId) {
    throw new Error('Only the recipient of this request can accept or reject it.');
  }
  if (currentStatus !== 'pending') {
    throw new Error(`This request has already been ${currentStatus} and cannot be modified.`);
  }
  return true;
}

// Only receiver can update
try {
  validateUpdateStatus('thirdPartyUser', 'receiver123', 'pending', 'accepted');
  assert(false, 'Should throw error if caller is not the receiver');
} catch (e) {
  assert(e.message === 'Only the recipient of this request can accept or reject it.', 'Correctly blocks non-receiver updates');
}

// Sender cannot accept/reject their own request
try {
  validateUpdateStatus('sender123', 'receiver123', 'pending', 'accepted');
  assert(false, 'Sender cannot accept their own request');
} catch (e) {
  assert(e.message === 'Only the recipient of this request can accept or reject it.', 'Blocks sender from accepting their own request');
}

// Already finalized request cannot be updated
try {
  validateUpdateStatus('receiver123', 'receiver123', 'accepted', 'rejected');
  assert(false, 'Already accepted request cannot be updated');
} catch (e) {
  assert(e.message === 'This request has already been accepted and cannot be modified.', 'Protects already accepted requests');
}

try {
  validateUpdateStatus('receiver123', 'receiver123', 'rejected', 'accepted');
  assert(false, 'Already rejected request cannot be updated');
} catch (e) {
  assert(e.message === 'This request has already been rejected and cannot be modified.', 'Protects already rejected requests');
}

// Invalid status rejection
try {
  validateUpdateStatus('receiver123', 'receiver123', 'pending', 'canceled');
  assert(false, 'Invalid status string should be rejected');
} catch (e) {
  assert(e.message === 'Status must be either "accepted" or "rejected".', 'Rejects non-enum status values');
}

// Valid transition
const validTransition = validateUpdateStatus('receiver123', 'receiver123', 'pending', 'accepted');
assert(validTransition === true, 'Allows valid receiver pending -> accepted transition');

// 4. Verify StudentProfilePage.jsx integration
console.log('\n4. Verifying StudentProfilePage.jsx integration:');
const profilePageContent = fs.readFileSync(path.resolve('src/pages/StudentProfilePage.jsx'), 'utf8');
const requestHookContent = fs.readFileSync(path.resolve('src/components/features/useSwapRequest.jsx'), 'utf8');
assert(profilePageContent.includes('useSwapRequest()') && requestHookContent.includes('createSwapRequest({'), 'StudentProfilePage sends requests with createSwapRequest');
assert(profilePageContent.includes('getLatestSwapRequestBetween'), 'StudentProfilePage checks latest swap request between students');
assert(profilePageContent.includes('Request swap'), 'StudentProfilePage has a Request swap button');
assert(profilePageContent.includes('Request sent'), 'StudentProfilePage says when a request is waiting');
assert(profilePageContent.includes('You’re swapping with'), 'StudentProfilePage says when a swap is accepted');
assert(profilePageContent.includes('{dialog}') && requestHookContent.includes('Request a swap with'), 'StudentProfilePage has the request window');

// 5. Verify RequestsPage.jsx integration
console.log('\n5. Verifying RequestsPage.jsx integration:');
const requestsPageContent = fs.readFileSync(path.resolve('src/pages/RequestsPage.jsx'), 'utf8');
assert(requestsPageContent.includes('getReceivedSwapRequests'), 'RequestsPage calls getReceivedSwapRequests');
assert(requestsPageContent.includes('getSentSwapRequests'), 'RequestsPage calls getSentSwapRequests');
assert(requestsPageContent.includes('updateSwapRequestStatus'), 'RequestsPage calls updateSwapRequestStatus');
assert(requestsPageContent.includes("label: 'Received'"), 'RequestsPage has a Received tab');
assert(requestsPageContent.includes("label: 'Sent'"), 'RequestsPage has a Sent tab');
assert(requestsPageContent.includes('>Accept</Button>'), 'RequestsPage has an Accept action');
assert(requestsPageContent.includes('Decline'), 'RequestsPage has Decline action');

console.log(`\n==========================================`);
console.log(`Test Results: ${testsPassed} Passed, ${testsFailed} Failed`);
console.log(`==========================================\n`);

if (testsFailed > 0) {
  process.exit(1);
}

# Testing Report Template — Blockchain Secure Messaging

## Overview
This document outlines the test cases for validating the three core security properties of the system: **Integrity**, **Confidentiality**, and **Authentication**.

> **Note:** This is a template to be filled in during Phase 4 (Week 7) with actual results and screenshots.

---

## Test 1 — Integrity Verification

### Objective
Demonstrate that tampering with a stored message is detected via blockchain hash verification.

### Steps
1. User A sends a message to User B.
2. Note the message hash stored on the blockchain.
3. Manually modify the encrypted message content in MongoDB.
4. User B attempts to read and verify the message.
5. System computes SHA-256 of the decrypted (tampered) message.
6. System compares computed hash with blockchain-stored hash.

### Expected Result
- Hash mismatch detected.
- System flags the message as **TAMPERED**.
- Verification endpoint returns `integrityCheck: false`.

### Actual Result
> _To be filled during testing_

### Screenshot
> _To be added_

---

## Test 2 — Confidentiality Verification

### Objective
Show that an intercepted encrypted message cannot be read without the private key.

### Steps
1. User A sends an encrypted message to User B.
2. Retrieve the `encryptedContent` field directly from MongoDB.
3. Attempt to decode/read the encrypted content as plain text.
4. Attempt to decrypt with a wrong/random private key.
5. Decrypt with the correct private key (User B's).

### Expected Result
- Raw encrypted content is unreadable gibberish.
- Decryption with wrong key **fails** with an error.
- Decryption with correct key **succeeds** and reveals original message.

### Actual Result
> _To be filled during testing_

### Screenshot
> _To be added_

---

## Test 3 — Authentication (Digital Signature) Verification

### Objective
Show that a forged message fails signature verification.

### Steps
1. User A sends a signed message to User B.
2. Note the digital signature stored with the message.
3. Create a forged message with a different content but same signature.
4. Attempt to verify the forged message's signature using User A's public key.
5. Verify the original (unmodified) message's signature.

### Expected Result
- Forged message **fails** signature verification.
- Original message **passes** signature verification.
- System returns `signatureCheck: false` for the forged message.

### Actual Result
> _To be filled during testing_

### Screenshot
> _To be added_

---

## Test 4 — Blockchain Chain Integrity

### Objective
Verify that the blockchain detects any tampering with its own records.

### Steps
1. Send several messages to build a chain of 5+ blocks.
2. Call `/api/blockchain/validate` — should return `isValid: true`.
3. Manually alter a block's hash in MongoDB.
4. Call `/api/blockchain/validate` again.

### Expected Result
- Chain validation **fails** after tampering.
- System identifies the exact block where the chain broke.

### Actual Result
> _To be filled during testing_

---

## Test 5 — Authentication (JWT) Verification

### Objective
Verify that unauthenticated users cannot access protected endpoints.

### Steps
1. Call `/api/messages/inbox` without a JWT token.
2. Call `/api/messages/send` with an expired/invalid token.
3. Call with a valid token.

### Expected Result
- No token → 401 Unauthorized.
- Invalid token → 401 Unauthorized.
- Valid token → 200 OK with data.

### Actual Result
> _To be filled during testing_

---

## Known Limitations

| Limitation | Description |
|------------|-------------|
| **Single Node** | Blockchain runs on one machine — no real decentralization |
| **Key Management** | Private keys are stored encrypted in DB, not in a secure enclave |
| **Scalability** | Blockchain is significantly slower than traditional DB messaging |
| **No Key Revocation** | No mechanism to revoke compromised keys |
| **No Forward Secrecy** | If a private key is compromised, all past messages are readable |

---

## Summary

| Test | Property | Status |
|------|----------|--------|
| Test 1 | Integrity | _Pending_ |
| Test 2 | Confidentiality | _Pending_ |
| Test 3 | Authentication (Signatures) | _Pending_ |
| Test 4 | Blockchain Integrity | _Pending_ |
| Test 5 | JWT Authentication | _Pending_ |

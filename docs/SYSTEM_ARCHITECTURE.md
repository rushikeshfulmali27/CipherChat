# System Architecture — Blockchain-Based Secure Messaging

## High-Level Architecture (Three-Layer Design)

```
┌─────────────────────────────────────────────────────────────────┐
│                    LAYER 1 — USER LAYER                         │
│                      (React Frontend)                           │
│                                                                 │
│  ┌──────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────┐  │
│  │ Register │  │    Login     │  │   Send    │  │  Receive  │  │
│  │   Page   │  │    Page      │  │  Message  │  │  Message  │  │
│  └──────────┘  └──────────────┘  └───────────┘  └───────────┘  │
│                                                                 │
│  ┌──────────────────────┐  ┌────────────────────────────────┐   │
│  │  Blockchain Explorer │  │  Message Integrity Verifier    │   │
│  └──────────────────────┘  └────────────────────────────────┘   │
└─────────────────────────┬───────────────────────────────────────┘
                          │ REST API (HTTP/JSON)
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                 LAYER 2 — CRYPTOGRAPHY LAYER                    │
│                   (Node.js + Express.js)                        │
│                                                                 │
│  ┌────────────────┐  ┌────────────────┐  ┌──────────────────┐   │
│  │  Key Pair      │  │  Message       │  │  Digital         │   │
│  │  Generation    │  │  Encryption/   │  │  Signature       │   │
│  │  (RSA)         │  │  Decryption    │  │  Sign/Verify     │   │
│  └────────────────┘  └────────────────┘  └──────────────────┘   │
│                                                                 │
│  ┌────────────────┐  ┌────────────────────────────────────────┐  │
│  │  SHA-256       │  │  JWT Authentication                   │  │
│  │  Hashing       │  │  (Login/Session Management)           │  │
│  └────────────────┘  └────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
              ┌───────────┴───────────┐
              ▼                       ▼
┌──────────────────────┐  ┌──────────────────────────────────────┐
│  LAYER 3 — BLOCKCHAIN│  │        OFF-CHAIN STORAGE             │
│       LAYER          │  │          (MongoDB)                    │
│   (Custom Node.js)   │  │                                      │
│                      │  │  ┌────────────────────────────────┐   │
│  ┌────────────────┐  │  │  │  Users Collection              │   │
│  │  Genesis Block │  │  │  │  - username, email             │   │
│  │                │  │  │  │  - publicKey, encryptedPrivKey │   │
│  │  Block 1       │  │  │  │  - passwordHash                │   │
│  │  - msgHash     │  │  │  └────────────────────────────────┘   │
│  │  - senderID    │  │  │                                      │
│  │  - receiverID  │  │  │  ┌────────────────────────────────┐   │
│  │  - timestamp   │  │  │  │  Messages Collection           │   │
│  │  - prevHash    │  │  │  │  - encryptedContent            │   │
│  │  - nonce       │  │  │  │  - senderID, receiverID        │   │
│  │                │  │  │  │  - blockchainTxHash            │   │
│  │  Block 2       │  │  │  │  - digitalSignature            │   │
│  │  ...           │  │  │  │  - timestamp                   │   │
│  └────────────────┘  │  │  └────────────────────────────────┘   │
│                      │  │                                      │
│  ┌────────────────┐  │  │  ┌────────────────────────────────┐   │
│  │ Proof-of-Work  │  │  │  │  Blockchain State Collection   │   │
│  │ Consensus      │  │  │  │  (backup/persistence)          │   │
│  └────────────────┘  │  │  └────────────────────────────────┘   │
└──────────────────────┘  └──────────────────────────────────────┘
```

---

## Data Flow Diagram — Sending a Message

```
┌──────────┐                                              ┌──────────────┐
│  SENDER  │                                              │   RECEIVER   │
│  (React) │                                              │   (React)    │
└────┬─────┘                                              └──────▲───────┘
     │                                                           │
     │ 1. Compose message                                        │
     │ 2. Fetch receiver's public key                            │
     ▼                                                           │
┌─────────────────────────────────────┐                          │
│     EXPRESS.js API SERVER           │                          │
│                                     │                          │
│  3. Encrypt message with            │                          │
│     receiver's RSA public key       │                          │
│                                     │                          │
│  4. Generate SHA-256 hash           │                          │
│     of original message             │                          │
│                                     │                          │
│  5. Sign hash with sender's         │                          │
│     RSA private key                 │                          │
│                                     │                          │
│  6. Store encrypted message ──────────────► MongoDB            │
│     in MongoDB                      │       (off-chain)        │
│                                     │                          │
│  7. Add block to blockchain ──────────────► Custom Blockchain  │
│     (hash + metadata only)          │       (on-chain)         │
│                                     │                          │
│  8. Return confirmation             │                          │
│     to sender                       │                          │
└─────────────────────────────────────┘                          │
                                                                 │
                                                                 │
┌─────────────────────────────────────┐                          │
│     RECEIVING FLOW                  │                          │
│                                     │                          │
│  9.  Receiver requests messages     │◄─────────────────────────┘
│                                     │
│  10. Fetch encrypted message        │
│      from MongoDB                   │
│                                     │
│  11. Fetch corresponding block      │
│      from blockchain                │
│                                     │
│  12. Verify sender's digital        │
│      signature using sender's       │
│      public key                     │
│                                     │
│  13. Decrypt message using          │
│      receiver's private key         │
│                                     │
│  14. Compute SHA-256 hash of        │
│      decrypted message              │
│                                     │
│  15. Compare hash with blockchain   │
│      record → INTEGRITY CHECK       │
│                                     │
│  16. Return decrypted message       │
│      + verification status          │
└─────────────────────────────────────┘
```

---

## Component Interaction Diagram

```
                    ┌─────────────────────────┐
                    │      React Frontend      │
                    │                           │
                    │  - AuthContext (JWT)       │
                    │  - MessageService          │
                    │  - BlockchainViewer        │
                    └───────────┬───────────────┘
                                │
                    REST API (axios/fetch)
                                │
                    ┌───────────▼───────────────┐
                    │    Express.js Backend      │
                    │                           │
                    │  Routes:                  │
                    │  ├── /api/auth             │
                    │  │   ├── POST /register    │
                    │  │   └── POST /login       │
                    │  ├── /api/messages         │
                    │  │   ├── POST /send        │
                    │  │   ├── GET  /inbox       │
                    │  │   └── GET  /verify/:id  │
                    │  ├── /api/blockchain       │
                    │  │   ├── GET  /chain       │
                    │  │   ├── GET  /block/:hash │
                    │  │   └── GET  /validate    │
                    │  └── /api/keys             │
                    │      └── GET  /public/:uid │
                    └──┬──────────┬─────────────┘
                       │          │
            ┌──────────▼──┐  ┌───▼──────────────┐
            │   MongoDB   │  │ Blockchain Module │
            │             │  │   (In-Memory +    │
            │  - users    │  │    Persisted to   │
            │  - messages │  │    MongoDB)       │
            │  - chain    │  │                   │
            └─────────────┘  └──────────────────┘
```

---

## Database Schema (MongoDB Collections)

### Users Collection
```json
{
  "_id": "ObjectId",
  "username": "string (unique)",
  "email": "string (unique)",
  "passwordHash": "string (bcrypt)",
  "publicKey": "string (PEM format)",
  "encryptedPrivateKey": "string (AES-encrypted PEM, encrypted with user's password)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Messages Collection
```json
{
  "_id": "ObjectId",
  "senderID": "ObjectId (ref: Users)",
  "receiverID": "ObjectId (ref: Users)",
  "encryptedContent": "string (RSA-encrypted message)",
  "messageHash": "string (SHA-256 hash of original message)",
  "digitalSignature": "string (sender's RSA signature of the hash)",
  "blockchainTxHash": "string (reference to block hash on chain)",
  "isRead": "boolean",
  "timestamp": "Date"
}
```

### Blockchain Collection (Persistence)
```json
{
  "_id": "ObjectId",
  "index": "number",
  "timestamp": "Date",
  "messageHash": "string",
  "senderID": "string",
  "receiverID": "string",
  "previousHash": "string",
  "nonce": "number",
  "hash": "string (SHA-256 of block)"
}
```

---

## Security Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 SECURITY LAYERS                          │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │  1. AUTHENTICATION (JWT)                          │  │
│  │     - bcrypt password hashing                     │  │
│  │     - JWT tokens with expiry                      │  │
│  │     - Protected API routes                        │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │  2. CONFIDENTIALITY (RSA Encryption)              │  │
│  │     - Each user has RSA key pair                   │  │
│  │     - Messages encrypted with receiver's pub key  │  │
│  │     - Private key encrypted at rest with AES      │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │  3. INTEGRITY (SHA-256 + Blockchain)              │  │
│  │     - Message hash stored on blockchain           │  │
│  │     - Blockchain is immutable (hash chaining)     │  │
│  │     - Tampering detected via hash mismatch        │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │  4. AUTHENTICATION (Digital Signatures)           │  │
│  │     - Sender signs message hash with private key  │  │
│  │     - Receiver verifies with sender's public key  │  │
│  │     - Non-repudiation of sent messages            │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## On-Chain vs Off-Chain Design Decision

| Aspect            | On-Chain (Blockchain)              | Off-Chain (MongoDB)                  |
|-------------------|------------------------------------|--------------------------------------|
| **Data Stored**   | Message hash, sender/receiver ID, timestamp | Encrypted message content, keys      |
| **Why**           | Immutability, integrity proof      | Scalability, privacy, performance    |
| **Size**          | ~256 bytes per block               | Variable (message dependent)         |
| **Access**        | Public (viewable by all)           | Private (auth required)             |
| **Mutability**    | Immutable                          | Mutable (but verified against chain) |

### Rationale
Storing full encrypted messages on-chain would make blocks extremely large and slow down the chain. By storing only the hash:
1. **Scalability**: Blocks remain small and uniform.
2. **Privacy**: Even on a public chain, only metadata is visible.
3. **Verification**: The hash acts as a fingerprint — any tampering to the off-chain message is detected instantly.

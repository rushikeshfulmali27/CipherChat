# Blockchain-Based Secure Messaging — Mini Project Plan

**Duration:** 8 Weeks | **Team:** 1–3 members | **Type:** Design + Prototype  
**Tech Stack:** MERN (MongoDB, Express.js, React, Node.js)

---

## Project Overview

The goal is to design and partially implement a secure messaging system where **blockchain ensures message integrity and decentralization**, while **cryptography ensures confidentiality**. This is a working prototype with solid documentation — not a full production system.

---

## Phase 1 — Research & Literature Review (Week 1)

Study the two core pillars of the project before writing a single line of code.

### Blockchain
- Understand how transactions, blocks, hashing, and consensus mechanisms work.
- Focus on building a **custom JavaScript/Node.js-based blockchain** (since we're using MERN stack).

### Cryptography
- **RSA or Elliptic Curve Cryptography (ECC)** for key pairs.
- **AES** for symmetric encryption.
- **SHA-256** hashing via Node.js `crypto` module.

### Deliverable
> A 2–3 page literature review and a clear problem statement.

---

## Phase 2 — System Architecture Design (Week 2)

Design the **three-layer architecture** of the system before implementation.

### Layer 1 — User Layer
- Registration, login (JWT-based auth via Express.js).
- Public/private key generation per user on registration.

### Layer 2 — Cryptography Layer
- Sender encrypts message with recipient's public key.
- Message hash is generated (SHA-256).
- Both are signed with sender's private key.

### Layer 3 — Blockchain Layer
- Only the **message hash + metadata** (sender, receiver, timestamp) is stored on-chain.
- The **encrypted message travels off-chain** (stored in MongoDB).

### Key Design Decision
> **Why store only the hash on-chain, not the full message?**  
> This addresses **scalability** (blockchain storage is expensive) and **privacy** (even if the chain is public, the actual message content is not exposed) at the same time.

### Deliverable
> System architecture diagram + data flow diagram.

---

## Phase 3 — Implementation (Weeks 3–6)

### Week 3 — Blockchain Module (Node.js)
- Build a simple custom blockchain in **JavaScript/Node.js** with blocks containing:
  - Message hash
  - Sender ID
  - Receiver ID
  - Timestamp
  - Previous block hash
- Implement **SHA-256 chaining** and a basic **proof-of-work** or **proof-of-authority** consensus.

### Week 4 — Cryptography Module (Node.js)
- Implement **RSA** key pair generation per user using Node.js `crypto` module.
- Encrypt messages using the recipient's public key.
- Decrypt using the recipient's private key.
- Sign messages using the sender's private key for authenticity.

### Week 5 — Messaging Module (Express.js API)
- Build the send/receive logic that ties the two modules together.
- **When a message is sent:** encrypt it → hash it → record hash on blockchain → store encrypted message in MongoDB.
- **When received:** fetch encrypted message from MongoDB → verify hash against blockchain → decrypt.

### Week 6 — Frontend UI (React)
- Build a responsive web interface using **React**.
- Features:
  - User registration and login
  - Send a message to another user
  - Receive and read messages
  - Verify message integrity against blockchain
  - View blockchain explorer (list of blocks)

### Deliverable
> Working prototype with source code on GitHub.

---

## Phase 4 — Testing & Security Analysis (Week 7)

Test the three core security properties of the system:

### Integrity
- Tamper with a stored message in MongoDB.
- Show that hash verification on the blockchain **detects the tampering**.

### Confidentiality
- Show that an intercepted encrypted message **cannot be read** without the private key.

### Authentication
- Show that a forged message **fails signature verification**.

### Known Limitations to Document
- Key management challenges
- Scalability constraints
- Single-node blockchain (no real decentralization)

### Deliverable
> Test report with screenshots or logs of each test case.

---

## Phase 5 — Documentation & Presentation (Week 8)

### Project Report Sections
1. Introduction & Problem Statement
2. Literature Review
3. System Architecture
4. Implementation Details
5. Security Analysis
6. Results & Screenshots
7. Limitations & Future Work
8. Conclusion & References

### Presentation
- Prepare a **10–15 minute demo** showing:
  - A message being sent
  - Recorded on the blockchain
  - Verified on receipt

### Deliverable
> Final report (PDF) + presentation slides + GitHub repository.

---

## Tech Stack (MERN-Based)

| Component       | Tool                                          |
|-----------------|-----------------------------------------------|
| **Blockchain**  | Custom Node.js blockchain                     |
| **Cryptography**| Node.js `crypto` module / `node-forge`        |
| **Backend**     | Node.js + Express.js                          |
| **Frontend**    | React.js                                      |
| **Database**    | MongoDB (off-chain encrypted messages)        |
| **Auth**        | JWT (JSON Web Tokens)                         |
| **Hashing**     | SHA-256 via Node.js `crypto`                  |
| **API**         | RESTful APIs via Express.js                   |

---

## Key Challenges to Address in Report

1. **What goes on-chain vs off-chain** — the most important design decision.
2. **Key distribution** — how do users securely share public keys?
3. **Scalability trade-off** — blockchain is slower than traditional messaging; acknowledge this honestly.
4. **No real decentralisation** — the blockchain runs on one machine in this mini project; describe how it would scale in future work.

# Literature Review — Blockchain-Based Secure Messaging

## 1. Introduction

Digital communication has become fundamental to modern society, yet the security of messaging systems remains a critical concern. Traditional messaging platforms rely on centralized servers, creating single points of failure for both security and availability. This literature review examines the convergence of blockchain technology and cryptography as a solution for building secure, tamper-proof messaging systems.

---

## 2. Blockchain Technology

### 2.1 Fundamentals
A blockchain is a distributed, immutable ledger consisting of blocks linked via cryptographic hash functions (Nakamoto, 2008). Each block contains a hash of the previous block, creating a chain where altering any block invalidates all subsequent blocks.

### 2.2 Key Components
- **Blocks**: Data containers holding transactions and metadata
- **Hashing**: SHA-256 or similar algorithms create fixed-size fingerprints of data
- **Consensus Mechanisms**: Protocols ensuring all nodes agree on the chain state
  - *Proof-of-Work (PoW)*: Miners solve computational puzzles to add blocks
  - *Proof-of-Authority (PoA)*: Trusted validators approve transactions

### 2.3 Relevance to Messaging
Blockchain provides **immutability** and **transparency** — once a message record is on-chain, it cannot be altered or deleted. This ensures message integrity without relying on a trusted third party.

### References
- Nakamoto, S. (2008). *Bitcoin: A Peer-to-Peer Electronic Cash System*
- Buterin, V. (2014). *Ethereum: A Next-Generation Smart Contract and Decentralized Application Platform*

---

## 3. Cryptography for Secure Communication

### 3.1 Asymmetric Encryption (RSA)
RSA (Rivest–Shamir–Adleman) uses a pair of keys — public and private. The sender encrypts with the recipient's public key; only the recipient's private key can decrypt. RSA-2048 is considered secure for current standards.

### 3.2 Symmetric Encryption (AES)
AES (Advanced Encryption Standard) uses a single shared key for both encryption and decryption. AES-256 provides strong security and is efficient for encrypting large data payloads.

### 3.3 Hybrid Encryption
In practice, RSA and AES are combined: a random AES key encrypts the message (fast), and RSA encrypts the AES key (secure key exchange). This is the approach used in TLS/SSL and PGP.

### 3.4 Digital Signatures
The sender signs a message hash with their private key, proving authenticity and non-repudiation. The receiver verifies using the sender's public key.

### 3.5 SHA-256 Hashing
SHA-256 produces a 256-bit hash that acts as a fingerprint for data. Any change in input produces a completely different hash, enabling integrity verification.

### References
- Stallings, W. (2017). *Cryptography and Network Security: Principles and Practice*
- Menezes, A., et al. (1996). *Handbook of Applied Cryptography*

---

## 4. Existing Secure Messaging Solutions

| Platform       | Encryption           | Decentralized? | Blockchain? |
|----------------|----------------------|----------------|-------------|
| WhatsApp       | End-to-end (Signal)  | No             | No          |
| Signal         | End-to-end (Signal)  | No             | No          |
| Telegram       | Client-server TLS    | No             | No          |
| Status.im      | End-to-end           | Yes            | Ethereum    |
| Session         | End-to-end           | Yes            | Oxen chain  |

### Gap Identified
Most mainstream messaging apps use end-to-end encryption but remain centralized. Blockchain-based solutions exist but are complex and heavyweight. There is a need for a **simple, educational prototype** that demonstrates how blockchain and cryptography can work together for secure messaging.

---

## 5. Problem Statement

**Problem:** Centralized messaging platforms are vulnerable to server-side breaches, metadata surveillance, and single points of failure. Even with end-to-end encryption, the integrity of message delivery relies on trusting the server.

**Proposed Solution:** A prototype secure messaging system that uses:
1. **RSA encryption** for message confidentiality
2. **Digital signatures** for sender authentication
3. **SHA-256 hashing + blockchain** for message integrity verification
4. **MongoDB** for off-chain encrypted message storage

This system demonstrates that blockchain can serve as an immutable audit trail for message integrity, complementing traditional encryption.

---

## 6. Summary

The combination of blockchain (for integrity) and cryptography (for confidentiality and authentication) addresses all three pillars of secure communication: **CIA triad** — Confidentiality, Integrity, and Availability. This project implements a working prototype to validate this approach.

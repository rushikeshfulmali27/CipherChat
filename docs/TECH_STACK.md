# Tech Stack — MERN-Based Blockchain Secure Messaging

## Stack Overview

This project uses the **MERN stack** (MongoDB, Express.js, React, Node.js) as the foundation.

---

## Component Breakdown

| Component         | Technology                                    |
|-------------------|-----------------------------------------------|
| **Frontend**      | React.js + React Router v6 + Axios            |
| **Backend**       | Node.js + Express.js                          |
| **Database**      | MongoDB + Mongoose ODM                        |
| **Auth**          | JWT (jsonwebtoken) + bcryptjs                 |
| **Blockchain**    | Custom Node.js blockchain (SHA-256 chaining)  |
| **Cryptography**  | Node.js `crypto` module (RSA + AES + SHA-256) |
| **Dev Tools**     | Nodemon, Postman, VS Code, MongoDB Compass    |

---

## API Structure

```
/api
├── /auth
│   ├── POST /register     — Register user + generate RSA keys
│   └── POST /login        — Authenticate + return JWT
├── /messages
│   ├── POST /send         — Encrypt, hash, store, add to chain
│   ├── GET  /inbox        — Get user's received messages
│   ├── GET  /sent         — Get user's sent messages
│   └── GET  /verify/:id   — Verify message against blockchain
├── /blockchain
│   ├── GET  /chain        — Get full blockchain
│   ├── GET  /block/:hash  — Get specific block
│   └── GET  /validate     — Validate entire chain integrity
└── /keys
    └── GET  /public/:uid  — Get user's public key
```

---

## Folder Structure

```
project-root/
├── client/                    # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/          (Login.jsx, Register.jsx)
│   │   │   ├── Messages/     (Inbox.jsx, SendMessage.jsx, VerifyMessage.jsx)
│   │   │   ├── Blockchain/   (BlockchainExplorer.jsx, BlockDetail.jsx)
│   │   │   └── Layout/       (Navbar.jsx, Footer.jsx)
│   │   ├── context/           (AuthContext.jsx)
│   │   ├── services/          (authService.js, messageService.js, blockchainService.js)
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
│
├── server/                    # Node.js + Express Backend
│   ├── config/                (db.js)
│   ├── models/                (User.js, Message.js, Block.js)
│   ├── routes/                (auth.js, messages.js, blockchain.js, keys.js)
│   ├── middleware/            (authMiddleware.js)
│   ├── blockchain/            (Block.js, Blockchain.js)
│   ├── crypto/                (keyManager.js, encryption.js, signing.js, hashing.js)
│   ├── server.js
│   └── package.json
│
├── docs/                      # Architecture & Documentation
└── README.md
```

---

## NPM Dependencies

### Backend
- express, mongoose, jsonwebtoken, bcryptjs, cors, dotenv, express-validator

### Frontend
- react, react-dom, react-router-dom, axios, react-icons

---

## Block Structure

```javascript
{
  index: Number,
  timestamp: Date,
  messageHash: String,      // SHA-256 of original message
  senderID: String,
  receiverID: String,
  previousHash: String,     // Hash of the previous block
  nonce: Number,            // For proof-of-work
  hash: String              // SHA-256 of this block
}
```

---

## Cryptography Approach

| Aspect             | Choice                                     |
|--------------------|--------------------------------------------|
| Key Generation     | RSA 2048-bit via `crypto.generateKeyPair`  |
| Encryption         | RSA-OAEP with SHA-256 padding              |
| Signing            | RSA-SHA256 digital signatures              |
| Hashing            | SHA-256 via `crypto.createHash`            |
| Key Storage        | Private key AES-encrypted at rest          |

**Hybrid encryption** approach for large messages:
1. Generate random AES-256 key per message
2. Encrypt message with AES-256-CBC
3. Encrypt AES key with recipient's RSA public key
4. Send both encrypted message and encrypted AES key

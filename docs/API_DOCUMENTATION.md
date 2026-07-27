# API Documentation — Blockchain Secure Messaging

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## 1. Auth Routes (`/api/auth`)

### POST `/api/auth/register`
Register a new user. Generates RSA key pair automatically.

**Request Body:**
```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "securePassword123"
}
```

**Response (201):**
```json
{
  "success": true,
  "token": "eyJhbGciOi...",
  "user": {
    "id": "64a...",
    "username": "alice",
    "email": "alice@example.com",
    "publicKey": "-----BEGIN PUBLIC KEY-----\nMIIBI..."
  }
}
```

### POST `/api/auth/login`
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "alice@example.com",
  "password": "securePassword123"
}
```

**Response (200):**
```json
{
  "success": true,
  "token": "eyJhbGciOi...",
  "user": {
    "id": "64a...",
    "username": "alice"
  }
}
```

---

## 2. Message Routes (`/api/messages`) — Protected

### POST `/api/messages/send`
Send an encrypted message. Server handles encryption, hashing, and blockchain recording.

**Request Body:**
```json
{
  "receiverID": "64b...",
  "content": "Hello, this is a secret message!"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": {
    "id": "64c...",
    "blockHash": "a1b2c3d4...",
    "blockIndex": 5,
    "timestamp": "2026-04-21T10:30:00Z"
  }
}
```

### GET `/api/messages/inbox`
Get all messages received by the authenticated user.

**Response (200):**
```json
{
  "success": true,
  "messages": [
    {
      "id": "64c...",
      "senderUsername": "bob",
      "decryptedContent": "Hello Alice!",
      "timestamp": "2026-04-21T10:30:00Z",
      "isVerified": true,
      "blockHash": "a1b2c3d4..."
    }
  ]
}
```

### GET `/api/messages/sent`
Get all messages sent by the authenticated user.

### GET `/api/messages/verify/:messageId`
Verify a specific message's integrity against the blockchain.

**Response (200):**
```json
{
  "success": true,
  "verification": {
    "integrityCheck": true,
    "signatureCheck": true,
    "blockchainRecord": {
      "blockIndex": 5,
      "storedHash": "abc123...",
      "computedHash": "abc123...",
      "match": true
    }
  }
}
```

---

## 3. Blockchain Routes (`/api/blockchain`) — Protected

### GET `/api/blockchain/chain`
Get the full blockchain.

**Response (200):**
```json
{
  "success": true,
  "length": 6,
  "chain": [
    {
      "index": 0,
      "timestamp": "2026-04-01T00:00:00Z",
      "messageHash": "0",
      "senderID": "GENESIS",
      "receiverID": "GENESIS",
      "previousHash": "0",
      "nonce": 0,
      "hash": "genesis_hash..."
    }
  ]
}
```

### GET `/api/blockchain/block/:hash`
Get a specific block by its hash.

### GET `/api/blockchain/validate`
Validate the entire blockchain integrity.

**Response (200):**
```json
{
  "success": true,
  "isValid": true,
  "totalBlocks": 6,
  "message": "Blockchain integrity verified successfully"
}
```

---

## 4. Key Routes (`/api/keys`) — Protected

### GET `/api/keys/public/:userId`
Get a user's public key (needed for sending encrypted messages).

**Response (200):**
```json
{
  "success": true,
  "userId": "64a...",
  "username": "bob",
  "publicKey": "-----BEGIN PUBLIC KEY-----\nMIIBI..."
}
```

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "error": "Error message description"
}
```

| Status Code | Meaning                              |
|-------------|--------------------------------------|
| 400         | Bad request / validation error       |
| 401         | Unauthorized / invalid token         |
| 404         | Resource not found                   |
| 500         | Internal server error                |

# 🔐 Blockchain-Based Secure Messaging

A mini project demonstrating how **blockchain ensures message integrity** and **cryptography ensures confidentiality** in a secure messaging system, built with the **MERN stack**.

---

## 🎯 Project Goal

Design and implement a prototype secure messaging system where:
- **RSA encryption** protects message content (confidentiality)
- **Digital signatures** verify sender identity (authentication)
- **SHA-256 + Blockchain** ensures messages aren't tampered with (integrity)

---

## 🏗️ Architecture

```
┌─────────────────────┐
│   React Frontend    │  ← User Interface
└─────────┬───────────┘
          │ REST API
┌─────────▼───────────┐
│  Express.js Backend │  ← Crypto + Business Logic
└──┬──────────┬───────┘
   │          │
   ▼          ▼
MongoDB    Blockchain
(off-chain)  (on-chain)
```

**Key Design:** Only message hashes go on-chain. Encrypted messages are stored off-chain in MongoDB.

---

## 🛠️ Tech Stack

| Component      | Technology                          |
|----------------|-------------------------------------|
| Frontend       | React.js                            |
| Backend        | Node.js + Express.js                |
| Database       | MongoDB + Mongoose                  |
| Blockchain     | Custom Node.js blockchain           |
| Cryptography   | Node.js `crypto` (RSA + SHA-256)    |
| Authentication | JWT + bcrypt                        |

---

## 📁 Documentation

| Document | Description |
|----------|-------------|
| [Project Plan](docs/PROJECT_PLAN.md) | 8-week phased project plan |
| [System Architecture](docs/SYSTEM_ARCHITECTURE.md) | Three-layer architecture + data flow diagrams |
| [Tech Stack](docs/TECH_STACK.md) | MERN stack details + folder structure |
| [API Documentation](docs/API_DOCUMENTATION.md) | REST API endpoints with examples |
| [Literature Review](docs/LITERATURE_REVIEW.md) | Research on blockchain & cryptography |
| [Testing Report](docs/TESTING_REPORT.md) | Security test cases template |

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### Setup
```bash
# Clone the repository
git clone <repo-url>
cd blockchain-secure-messaging

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install

# Start MongoDB (if local)
mongod

# Start backend
cd ../server
npm run dev

# Start frontend (in a new terminal)
cd ../client
npm start
```

---

## 📜 License

This project is for educational purposes — part of a Data Security mini project.

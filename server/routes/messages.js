const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');
const Message = require('../models/Message');
const blockchain = require('../blockchain/Blockchain');
const { sha256 } = require('../crypto/hashing');
const { encryptMessage, decryptMessage } = require('../crypto/encryption');
const { signData, verifySignature } = require('../crypto/signing');
const { decryptPrivateKey } = require('../crypto/keyManager');

/**
 * POST /api/messages/send
 * Send an encrypted message to another user.
 * Flow: encrypt → hash → sign → store in MongoDB → record hash on blockchain
 */
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { receiverID, content, password, ttl } = req.body;

    if (!receiverID || !content || !password) {
      return res.status(400).json({
        success: false,
        error: 'receiverID, content, and password are required',
      });
    }

    // Get receiver's public key
    const receiver = await User.findById(receiverID);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        error: 'Recipient user not found',
      });
    }

    if (receiverID === req.userId.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot send a message to yourself',
      });
    }

    // Get sender's private key (decrypt with password)
    const sender = await User.findById(req.userId);
    let senderPrivateKey;
    try {
      senderPrivateKey = decryptPrivateKey(sender.encryptedPrivateKey, password);
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: 'Invalid password — cannot access private key',
      });
    }

    // Step 1: Hash the original message
    const messageHash = sha256(content);

    // Step 2: Sign the hash with sender's private key
    const digitalSignature = signData(messageHash, senderPrivateKey);

    // Step 3: Encrypt message with receiver's public key (hybrid encryption)
    const { encryptedMessage, encryptedAESKey, iv } = encryptMessage(
      content,
      receiver.publicKey
    );

    // Step 4: Add block to blockchain (only hash + metadata)
    const block = await blockchain.addBlock(
      messageHash,
      req.userId.toString(),
      receiverID
    );

    // Step 5: Calculate expiry if TTL is provided
    let expiresAt = null;
    if (ttl) {
      const ttlMap = { '1h': 3600000, '24h': 86400000, '7d': 604800000 };
      const ms = ttlMap[ttl];
      if (ms) {
        expiresAt = new Date(Date.now() + ms);
      }
    }

    // Step 6: Store encrypted message in MongoDB (off-chain)
    const queuedAt = new Date();
    const message = await Message.create({
      senderID: req.userId,
      receiverID,
      encryptedContent: encryptedMessage,
      encryptedAESKey,
      iv,
      messageHash,
      digitalSignature,
      blockchainHash: block.hash,
      blockIndex: block.index,
      status: 'queued',
      queuedAt,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      message: {
        id: message._id,
        receiverUsername: receiver.username,
        blockHash: block.hash,
        blockIndex: block.index,
        messageHash,
        timestamp: message.createdAt,
        expiresAt: message.expiresAt,
      },
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while sending message',
    });
  }
});

/**
 * GET /api/messages/inbox
 * Get all messages received by the authenticated user (decrypted)
 */
router.get('/inbox', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.find({ receiverID: req.userId })
      .populate('senderID', 'username email publicKey')
      .sort({ createdAt: -1 });

    const messageList = messages.map((msg) => ({
      id: msg._id,
      sender: msg.senderID
        ? {
            id: msg.senderID._id,
            username: msg.senderID.username,
          }
        : {
            id: null,
            username: msg.senderDisplay || 'Anonymous',
          },
      isAnonymous: !msg.senderID,
      anonymousSenderId: msg.anonymousSenderId,
      senderDisplay: msg.senderDisplay,
      messageHash: msg.messageHash,
      blockchainHash: msg.blockchainHash,
      blockIndex: msg.blockIndex,
      isRead: msg.isRead,
      timestamp: msg.createdAt,
      status: msg.status || 'queued',
      queuedAt: msg.queuedAt,
      deliveredAt: msg.deliveredAt,
      readAt: msg.readAt,
      // Self-destruct fields
      expiresAt: msg.expiresAt,
      isDestroyed: msg.isDestroyed,
      destroyedAt: msg.destroyedAt,
      // Encrypted content — client must decrypt with password
      // If destroyed, the content is gone forever
      requiresDecryption: !msg.isDestroyed,
    }));

    res.json({
      success: true,
      count: messageList.length,
      messages: messageList,
    });
  } catch (error) {
    console.error('Inbox error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching inbox',
    });
  }
});

/**
 * GET /api/messages/sent
 * Get all messages sent by the authenticated user
 */
router.get('/sent', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.find({ senderID: req.userId })
      .populate('receiverID', 'username email')
      .sort({ createdAt: -1 });

    const messageList = messages.map((msg) => ({
      id: msg._id,
      receiver: {
        id: msg.receiverID._id,
        username: msg.receiverID.username,
      },
      messageHash: msg.messageHash,
      blockchainHash: msg.blockchainHash,
      blockIndex: msg.blockIndex,
      timestamp: msg.createdAt,
      status: msg.status || 'queued',
      queuedAt: msg.queuedAt,
      deliveredAt: msg.deliveredAt,
      readAt: msg.readAt,
      expiresAt: msg.expiresAt,
      isDestroyed: msg.isDestroyed,
      destroyedAt: msg.destroyedAt,
    }));

    res.json({
      success: true,
      count: messageList.length,
      messages: messageList,
    });
  } catch (error) {
    console.error('Sent messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching sent messages',
    });
  }
});

/**
 * POST /api/messages/decrypt/:id
 * Decrypt a specific message using the receiver's private key
 */
router.post('/decrypt/:id', authMiddleware, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({
        success: false,
        error: 'Password is required to decrypt the message',
      });
    }

    const message = await Message.findById(req.params.id)
      .populate('senderID', 'username publicKey');

    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    // Only the receiver can decrypt
    if (message.receiverID.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the recipient can decrypt this message',
      });
    }

    // Decrypt receiver's private key
    const receiver = await User.findById(req.userId);
    let privateKey;
    try {
      privateKey = decryptPrivateKey(receiver.encryptedPrivateKey, password);
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: 'Invalid password — cannot access private key',
      });
    }

    // Decrypt the message
    const decryptedContent = decryptMessage(
      message.encryptedContent,
      message.encryptedAESKey,
      message.iv,
      privateKey
    );

    // Verify integrity: hash the decrypted message and compare with blockchain
    const computedHash = sha256(decryptedContent);
    const integrityCheck = computedHash === message.messageHash;

    // Verify digital signature
    const signatureCheck = verifySignature(
      message.messageHash,
      message.digitalSignature,
      message.senderID.publicKey
    );

    // Verify against blockchain
    const block = blockchain.getBlockByHash(message.blockchainHash);
    const blockchainCheck = block ? block.messageHash === message.messageHash : false;

    // Mark as read + update status
    if (!message.isRead) {
      message.isRead = true;
      message.status = 'read';
      message.readAt = new Date();
      await message.save();
    }

    res.json({
      success: true,
      message: {
        id: message._id,
        sender: message.senderID.username,
        content: decryptedContent,
        timestamp: message.createdAt,
      },
      verification: {
        integrityCheck,
        signatureCheck,
        blockchainCheck,
        computedHash,
        storedHash: message.messageHash,
        blockIndex: message.blockIndex,
      },
    });
  } catch (error) {
    console.error('Decrypt error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error decrypting message',
    });
  }
});

/**
 * GET /api/messages/verify/:id
 * Verify a message's integrity against the blockchain (without decryption)
 */
router.get('/verify/:id', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate('senderID', 'username publicKey');

    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    // Verify digital signature
    const signatureCheck = verifySignature(
      message.messageHash,
      message.digitalSignature,
      message.senderID.publicKey
    );

    // Verify against blockchain
    const block = blockchain.getBlockByHash(message.blockchainHash);
    const blockchainCheck = block
      ? block.messageHash === message.messageHash
      : false;

    res.json({
      success: true,
      verification: {
        signatureCheck,
        blockchainCheck,
        messageHash: message.messageHash,
        blockchainHash: message.blockchainHash,
        blockIndex: message.blockIndex,
        blockFound: !!block,
      },
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error verifying message',
    });
  }
});

/**
 * POST /api/messages/deliver
 * Called on login — marks all 'queued' messages for the user as 'delivered'
 */
router.post('/deliver', authMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const result = await Message.updateMany(
      { receiverID: req.userId, status: 'queued' },
      { $set: { status: 'delivered', deliveredAt: now } }
    );

    res.json({
      success: true,
      deliveredCount: result.modifiedCount,
      deliveredAt: now.toISOString(),
    });
  } catch (error) {
    console.error('Deliver error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error delivering messages',
    });
  }
});

/**
 * PATCH /api/messages/:id/read
 * Mark a single message as read
 */
router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }
    if (message.receiverID.toString() !== req.userId.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    const now = new Date();
    message.status = 'read';
    message.readAt = now;
    message.isRead = true;
    await message.save();

    res.json({
      success: true,
      readAt: now.toISOString(),
    });
  } catch (error) {
    console.error('Read error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * GET /api/messages/:id/proof
 * Returns a blockchain timestamp proof certificate for a message
 */
router.get('/:id/proof', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate('senderID', 'username')
      .populate('receiverID', 'username');

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    // Only sender or receiver can get the proof
    const userId = req.userId.toString();
    if (message.senderID._id.toString() !== userId && message.receiverID._id.toString() !== userId) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    const block = blockchain.getBlockByHash(message.blockchainHash);

    res.json({
      success: true,
      proof: {
        messageId: message._id,
        sender: message.senderID.username,
        recipient: message.receiverID.username,
        messageHash: message.messageHash,
        queuedAt: message.queuedAt || message.createdAt,
        deliveredAt: message.deliveredAt,
        readAt: message.readAt,
        status: message.status || 'queued',
        blockIndex: message.blockIndex,
        blockHash: message.blockchainHash,
        blockTimestamp: block ? block.timestamp : null,
        proofType: 'BLOCKCHAIN_TIMESTAMP',
        chainLength: blockchain.chain.length,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Proof error:', error);
    res.status(500).json({ success: false, error: 'Server error generating proof' });
  }
});

/**
 * GET /api/messages/:id/expiry
 * Returns the expiry status of a message
 */
router.get('/:id/expiry', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    // Only sender or receiver can check expiry
    const userId = req.userId.toString();
    if (message.senderID.toString() !== userId && message.receiverID.toString() !== userId) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    const now = Date.now();
    const timeRemainingMs = message.expiresAt
      ? Math.max(0, new Date(message.expiresAt).getTime() - now)
      : null;

    res.json({
      success: true,
      expiry: {
        messageId: message._id,
        expiresAt: message.expiresAt,
        isDestroyed: message.isDestroyed,
        destroyedAt: message.destroyedAt,
        timeRemainingMs,
      },
    });
  } catch (error) {
    console.error('Expiry check error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;

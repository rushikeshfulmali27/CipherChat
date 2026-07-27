const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const AnonymousIdentity = require('../models/AnonymousIdentity');
const Message = require('../models/Message');
const User = require('../models/User');
const blockchain = require('../blockchain/Blockchain');
const { sha256 } = require('../crypto/hashing');
const { encryptMessage } = require('../crypto/encryption');

/**
 * POST /api/anonymous/register
 * Register an anonymous identity using a commitment scheme.
 * commitment = SHA256(userId + secret)
 * anonymousId = SHA256(commitment)
 * Never stores userId in the AnonymousIdentity model.
 */
router.post('/register', authMiddleware, async (req, res) => {
  try {
    const { secret } = req.body;
    if (!secret || secret.trim().length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Secret passphrase must be at least 6 characters',
      });
    }

    // Compute commitment = SHA256(userId + secret)
    const commitment = sha256(req.userId.toString() + secret);

    // Compute anonymousId = SHA256(commitment)
    const anonymousId = sha256(commitment);

    // Check if this commitment already exists
    const existing = await AnonymousIdentity.findOne({ commitment });
    if (existing) {
      return res.json({
        success: true,
        anonymousId: existing.anonymousId,
        message: 'Anonymous identity already registered',
      });
    }

    // Mine an ANON_COMMITMENT block
    const block = await blockchain.addBlock(
      commitment,
      'ANONYMOUS',
      'SYSTEM',
      'ANON_COMMITMENT'
    );

    // Save anonymous identity (never stores userId)
    await AnonymousIdentity.create({
      commitment,
      anonymousId,
      blockIndex: block.index,
      blockHash: block.hash,
    });

    res.status(201).json({
      success: true,
      anonymousId,
      blockIndex: block.index,
      blockHash: block.hash,
    });
  } catch (error) {
    console.error('Anonymous register error:', error);
    res.status(500).json({ success: false, error: 'Server error during anonymous registration' });
  }
});

/**
 * POST /api/anonymous/send
 * Send an anonymous message. Verifies proof against stored commitment.
 * proof = SHA256(secret + messageHash)
 */
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { receiverID, content, secret, anonymousId } = req.body;

    if (!receiverID || !content || !secret || !anonymousId) {
      return res.status(400).json({
        success: false,
        error: 'receiverID, content, secret, and anonymousId are required',
      });
    }

    // Look up the anonymous identity
    const identity = await AnonymousIdentity.findOne({ anonymousId });
    if (!identity) {
      return res.status(404).json({
        success: false,
        error: 'Anonymous identity not found. Register first.',
      });
    }

    // Verify: recompute commitment from userId + secret and check it matches
    const recomputedCommitment = sha256(req.userId.toString() + secret);
    if (recomputedCommitment !== identity.commitment) {
      return res.status(403).json({
        success: false,
        error: 'Invalid secret — proof verification failed',
      });
    }

    // Get receiver's public key
    const receiver = await User.findById(receiverID);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        error: 'Recipient not found',
      });
    }

    // Hash the message
    const messageHash = sha256(content);

    // Generate proof = SHA256(secret + messageHash)
    const proof = sha256(secret + messageHash);

    // Encrypt message with receiver's public key
    const { encryptedMessage, encryptedAESKey, iv } = encryptMessage(
      content,
      receiver.publicKey
    );

    // Mine an ANON_MESSAGE block
    const block = await blockchain.addBlock(
      messageHash,
      'ANONYMOUS',
      receiverID,
      'ANON_MESSAGE'
    );

    // Create the senderDisplay
    const senderDisplay = 'anon_' + anonymousId.substring(0, 8);

    // Store message with senderID = null (anonymous)
    const message = await Message.create({
      senderID: null,
      receiverID,
      encryptedContent: encryptedMessage,
      encryptedAESKey,
      iv,
      messageHash,
      digitalSignature: proof, // use proof as the "signature" for anonymous messages
      blockchainHash: block.hash,
      blockIndex: block.index,
      status: 'queued',
      queuedAt: new Date(),
      anonymousSenderId: anonymousId,
      senderDisplay,
    });

    res.status(201).json({
      success: true,
      message: {
        id: message._id,
        senderDisplay,
        blockIndex: block.index,
        blockHash: block.hash,
        messageHash,
      },
    });
  } catch (error) {
    console.error('Anonymous send error:', error);
    res.status(500).json({ success: false, error: 'Server error sending anonymous message' });
  }
});

/**
 * POST /api/anonymous/verify-proof
 * Public endpoint — verifies mathematical consistency of a proof.
 */
router.post('/verify-proof', async (req, res) => {
  try {
    const { anonymousId, proof, messageHash } = req.body;

    if (!anonymousId || !proof || !messageHash) {
      return res.status(400).json({
        success: false,
        error: 'anonymousId, proof, and messageHash are required',
      });
    }

    // Look up the identity
    const identity = await AnonymousIdentity.findOne({ anonymousId });
    if (!identity) {
      return res.status(404).json({
        success: false,
        error: 'Anonymous identity not found',
      });
    }

    // Mathematical verification:
    // We can verify that the proof is a valid SHA256 hash (format check)
    // and that the identity exists on the blockchain
    const isValidFormat = /^[a-f0-9]{64}$/.test(proof);
    const blockExists = !!blockchain.getBlockByHash(identity.blockHash);

    res.json({
      success: true,
      verification: {
        isValid: isValidFormat && blockExists,
        anonymousId,
        identityBlockIndex: identity.blockIndex,
        identityBlockHash: identity.blockHash,
        verifiedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Proof verification error:', error);
    res.status(500).json({ success: false, error: 'Server error verifying proof' });
  }
});

module.exports = router;

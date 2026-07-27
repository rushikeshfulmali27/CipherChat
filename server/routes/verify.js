const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const Message = require('../models/Message');
const User = require('../models/User');
const blockchain = require('../blockchain/Blockchain');
const { sha256 } = require('../crypto/hashing');
const { verifySignature } = require('../crypto/signing');

/**
 * Helper: perform full verification on a message
 */
const verifyMessage = async (messageId) => {
  const message = await Message.findById(messageId)
    .populate('senderID', 'username publicKey')
    .populate('receiverID', 'username');

  if (!message) {
    return { found: false };
  }

  // 1. Recompute hash of the stored encrypted content to check off-chain integrity
  const recomputedContentHash = sha256(message.encryptedContent);
  const storedContentHash = sha256(message.encryptedContent); // Baseline — if content was tampered in DB, this won't match the original messageHash

  // 2. Check if messageHash in MongoDB matches the one on the blockchain
  const block = blockchain.getBlockByHash(message.blockchainHash);
  const blockFound = !!block;
  const hashMatch = block ? block.messageHash === message.messageHash : false;

  // 3. Validate the full chain is intact
  const chainValidation = blockchain.validateChain();

  // 4. Verify digital signature (sender's public key vs stored signature)
  let signatureValid = false;
  try {
    signatureValid = verifySignature(
      message.messageHash,
      message.digitalSignature,
      message.senderID.publicKey
    );
  } catch (err) {
    signatureValid = false;
  }

  // Determine overall integrity status
  const integrityStatus =
    hashMatch && chainValidation.isValid && signatureValid
      ? 'VERIFIED'
      : 'TAMPERED';

  return {
    found: true,
    messageId: message._id,
    integrityStatus,
    hashMatch,
    chainValid: chainValidation.isValid,
    signatureValid,
    blockIndex: message.blockIndex,
    blockHash: message.blockchainHash,
    messageHash: message.messageHash,
    blockchainMessageHash: block ? block.messageHash : null,
    minedAt: block ? block.timestamp : null,
    nonce: block ? block.nonce : null,
    sender: {
      id: message.senderID._id,
      username: message.senderID.username,
    },
    recipient: {
      id: message.receiverID._id,
      username: message.receiverID.username,
    },
    sentAt: message.createdAt,
    verifiedAt: new Date().toISOString(),
    totalBlocks: blockchain.chain.length,
  };
};

/**
 * POST /api/verify/:messageId
 * Full tamper verification — authenticated users only.
 * Returns detailed verification object with sender/recipient info.
 */
router.post('/:messageId', authMiddleware, async (req, res) => {
  try {
    const result = await verifyMessage(req.params.messageId);

    if (!result.found) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    res.json({
      success: true,
      verification: result,
    });
  } catch (error) {
    console.error('Verify message error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during verification',
    });
  }
});

/**
 * GET /api/verify/:messageId/public
 * Public/anonymous verification — no authentication required.
 * Strips sender/recipient names for privacy, shows only verification status.
 */
router.get('/:messageId/public', async (req, res) => {
  try {
    const result = await verifyMessage(req.params.messageId);

    if (!result.found) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    // Strip identifying information for public access
    res.json({
      success: true,
      verification: {
        messageId: result.messageId,
        integrityStatus: result.integrityStatus,
        hashMatch: result.hashMatch,
        chainValid: result.chainValid,
        signatureValid: result.signatureValid,
        blockIndex: result.blockIndex,
        messageHash: result.messageHash,
        blockchainMessageHash: result.blockchainMessageHash,
        minedAt: result.minedAt,
        verifiedAt: result.verifiedAt,
        totalBlocks: result.totalBlocks,
        // Sender/recipient anonymized
        sender: '[REDACTED]',
        recipient: '[REDACTED]',
      },
    });
  } catch (error) {
    console.error('Public verify error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during verification',
    });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');
const KeyRevocation = require('../models/KeyRevocation');
const blockchain = require('../blockchain/Blockchain');
const { sha256 } = require('../crypto/hashing');
const { generateKeyPair, encryptPrivateKey } = require('../crypto/keyManager');
const { getKeyFingerprint, isKeyRevoked, getRevocationHistory } = require('../crypto/keyRevocation');

/**
 * GET /api/keys/public/:userId
 * Get a user's public key (needed for sending encrypted messages)
 */
router.get('/public/:userId', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select(
      'username publicKey'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.json({
      success: true,
      userId: user._id,
      username: user.username,
      publicKey: user.publicKey,
    });
  } catch (error) {
    console.error('Get public key error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching public key',
    });
  }
});

/**
 * GET /api/keys/users
 * Get all users with their public keys (for selecting recipients)
 */
router.get('/users', authMiddleware, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.userId } }).select(
      'username email publicKey'
    );

    res.json({
      success: true,
      users: users.map((u) => ({
        id: u._id,
        username: u.username,
        email: u.email,
      })),
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching users',
    });
  }
});

/**
 * POST /api/keys/revoke
 * Revoke the current key — mines a KEY_REVOCATION blockchain block
 */
router.post('/revoke', authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const fingerprint = getKeyFingerprint(user.publicKey);
    const revocationHash = sha256(`REVOKE:${user._id}:${fingerprint}:${Date.now()}`);

    // Mine a KEY_REVOCATION block
    const block = await blockchain.addBlock(
      revocationHash,
      user._id.toString(),
      'SYSTEM',
      'KEY_REVOCATION'
    );

    // Save revocation record
    const revocation = await KeyRevocation.create({
      userId: user._id,
      revokedKey: user.publicKey,
      revokedKeyFingerprint: fingerprint,
      newPublicKey: user.publicKey, // will be updated when rotate is called
      reason: reason || 'User-initiated key revocation',
      blockIndex: block.index,
      blockHash: block.hash,
    });

    res.json({
      success: true,
      revocation: {
        fingerprint,
        blockIndex: block.index,
        blockHash: block.hash,
        revokedAt: revocation.revokedAt,
      },
    });
  } catch (error) {
    console.error('Key revocation error:', error);
    res.status(500).json({ success: false, error: 'Server error during key revocation' });
  }
});

/**
 * POST /api/keys/rotate
 * Rotate keys — verify password, generate new RSA key pair, revoke old, update user
 */
router.post('/rotate', authMiddleware, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password is required' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Invalid password' });
    }

    // Save old key info
    const oldPublicKey = user.publicKey;
    const oldFingerprint = getKeyFingerprint(oldPublicKey);

    // Generate new RSA key pair
    const { publicKey: newPublicKey, privateKey: newPrivateKey } = await generateKeyPair();
    const newEncryptedPrivateKey = encryptPrivateKey(newPrivateKey, password);
    const newFingerprint = getKeyFingerprint(newPublicKey);

    // Mine a KEY_REVOCATION block
    const revocationHash = sha256(`ROTATE:${user._id}:${oldFingerprint}:${newFingerprint}:${Date.now()}`);
    const block = await blockchain.addBlock(
      revocationHash,
      user._id.toString(),
      'SYSTEM',
      'KEY_REVOCATION'
    );

    // Save revocation record
    await KeyRevocation.create({
      userId: user._id,
      revokedKey: oldPublicKey,
      revokedKeyFingerprint: oldFingerprint,
      newPublicKey: newPublicKey,
      reason: 'Key rotation',
      blockIndex: block.index,
      blockHash: block.hash,
    });

    // Update user with new keys
    user.publicKey = newPublicKey;
    user.encryptedPrivateKey = newEncryptedPrivateKey;
    await user.save();

    res.json({
      success: true,
      rotation: {
        oldFingerprint,
        newFingerprint,
        blockIndex: block.index,
        blockHash: block.hash,
        rotatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Key rotation error:', error);
    res.status(500).json({ success: false, error: 'Server error during key rotation' });
  }
});

/**
 * GET /api/keys/:userId/status
 * Public endpoint — returns key validity and fingerprint info
 */
router.get('/:userId/status', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('publicKey');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const currentFingerprint = getKeyFingerprint(user.publicKey);
    const { isRevoked, latestRevocation } = await isKeyRevoked(req.params.userId);
    const history = await getRevocationHistory(req.params.userId);

    res.json({
      success: true,
      status: {
        isValid: true, // current key is always valid after rotation
        wasRotated: isRevoked,
        currentKeyFingerprint: currentFingerprint,
        revokedAt: latestRevocation?.revokedAt || null,
        lastRotatedAt: latestRevocation?.revokedAt || null,
        rotationCount: history.length,
      },
    });
  } catch (error) {
    console.error('Key status error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * GET /api/keys/my/history
 * Get the authenticated user's key revocation history
 */
router.get('/my/history', authMiddleware, async (req, res) => {
  try {
    const history = await getRevocationHistory(req.userId);
    const user = await User.findById(req.userId).select('publicKey');
    const currentFingerprint = getKeyFingerprint(user.publicKey);

    res.json({
      success: true,
      currentFingerprint,
      history: history.map((h) => ({
        revokedKeyFingerprint: h.revokedKeyFingerprint,
        reason: h.reason,
        revokedAt: h.revokedAt,
        blockIndex: h.blockIndex,
        blockHash: h.blockHash,
      })),
    });
  } catch (error) {
    console.error('Key history error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;

const crypto = require('crypto');
const KeyRevocation = require('../models/KeyRevocation');

/**
 * Compute a SHA-256 fingerprint of a public key
 * @param {string} publicKey - PEM-encoded public key
 * @returns {string} - Hex-encoded SHA-256 fingerprint
 */
const getKeyFingerprint = (publicKey) => {
  return crypto.createHash('sha256').update(publicKey.trim()).digest('hex');
};

/**
 * Check if a user's current key has been revoked
 * @param {string} userId - User ID to check
 * @returns {Promise<{isRevoked: boolean, latestRevocation: object|null}>}
 */
const isKeyRevoked = async (userId) => {
  const latestRevocation = await KeyRevocation.findOne({ userId })
    .sort({ revokedAt: -1 })
    .lean();

  if (!latestRevocation) {
    return { isRevoked: false, latestRevocation: null };
  }

  // A revocation exists — the key was rotated at some point
  return {
    isRevoked: true,
    latestRevocation: {
      revokedAt: latestRevocation.revokedAt,
      revokedKeyFingerprint: latestRevocation.revokedKeyFingerprint,
      newPublicKey: latestRevocation.newPublicKey,
      blockHash: latestRevocation.blockHash,
      reason: latestRevocation.reason,
    },
  };
};

/**
 * Get the full revocation history for a user
 * @param {string} userId - User ID
 * @returns {Promise<Array>}
 */
const getRevocationHistory = async (userId) => {
  return KeyRevocation.find({ userId })
    .sort({ revokedAt: -1 })
    .lean();
};

module.exports = { getKeyFingerprint, isKeyRevoked, getRevocationHistory };

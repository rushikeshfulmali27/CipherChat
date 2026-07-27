const crypto = require('crypto');

/**
 * Generate SHA-256 hash of a given string
 * @param {string} data - The data to hash
 * @returns {string} - Hex-encoded SHA-256 hash
 */
const sha256 = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};

/**
 * Generate SHA-256 hash of a block's contents
 * @param {object} block - Block object with index, timestamp, messageHash, senderID, receiverID, previousHash, nonce
 * @returns {string} - Hex-encoded SHA-256 hash
 */
const hashBlock = (block) => {
  const blockString = `${block.index}${block.timestamp}${block.messageHash}${block.senderID}${block.receiverID}${block.previousHash}${block.blockType || 'MESSAGE'}${block.nonce}`;
  return sha256(blockString);
};

module.exports = { sha256, hashBlock };

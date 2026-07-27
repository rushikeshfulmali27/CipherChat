const { hashBlock } = require('../crypto/hashing');

/**
 * Block class for the custom blockchain.
 * Each block stores a message hash + metadata (not the actual message).
 * Supports multiple block types: MESSAGE, KEY_REVOCATION, ANON_COMMITMENT, ANON_MESSAGE, GROUP_MESSAGE
 */
class Block {
  /**
   * @param {number} index - Position in the chain
   * @param {string} messageHash - SHA-256 hash of the original message
   * @param {string} senderID - Sender's user ID
   * @param {string} receiverID - Receiver's user ID
   * @param {string} previousHash - Hash of the previous block
   * @param {string} blockType - Type of block (default: 'MESSAGE')
   */
  constructor(index, messageHash, senderID, receiverID, previousHash, blockType = 'MESSAGE') {
    this.index = index;
    this.timestamp = new Date().toISOString();
    this.messageHash = messageHash;
    this.senderID = senderID;
    this.receiverID = receiverID;
    this.previousHash = previousHash;
    this.blockType = blockType;
    this.nonce = 0;
    this.hash = '';
  }

  /**
   * Mine the block with proof-of-work
   * @param {number} difficulty - Number of leading zeros required
   */
  mineBlock(difficulty) {
    const target = '0'.repeat(difficulty);
    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = hashBlock(this);
    }
  }

  /**
   * Convert block to a plain object for storage
   */
  toJSON() {
    return {
      index: this.index,
      timestamp: this.timestamp,
      messageHash: this.messageHash,
      senderID: this.senderID,
      receiverID: this.receiverID,
      previousHash: this.previousHash,
      blockType: this.blockType,
      nonce: this.nonce,
      hash: this.hash,
    };
  }

  /**
   * Create a Block instance from a plain object (loaded from DB)
   */
  static fromJSON(data) {
    const block = new Block(
      data.index,
      data.messageHash,
      data.senderID,
      data.receiverID,
      data.previousHash,
      data.blockType || 'MESSAGE'
    );
    block.timestamp = data.timestamp;
    block.nonce = data.nonce;
    block.hash = data.hash;
    return block;
  }
}

module.exports = Block;

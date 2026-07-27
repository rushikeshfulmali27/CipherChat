const Block = require('./Block');
const { hashBlock } = require('../crypto/hashing');
const BlockModel = require('../models/BlockModel');

/**
 * Blockchain class — manages the chain of blocks.
 * Chain is kept in memory and persisted to MongoDB.
 */
class Blockchain {
  constructor() {
    this.chain = [];
    this.difficulty = parseInt(process.env.BLOCKCHAIN_DIFFICULTY) || 2;
  }

  /**
   * Initialize the blockchain — load from DB or create genesis block
   */
  async initialize() {
    const blocks = await BlockModel.find().sort({ index: 1 });

    if (blocks.length > 0) {
      this.chain = blocks.map((b) => Block.fromJSON(b.toObject()));
      console.log(`⛓️  Blockchain loaded: ${this.chain.length} blocks`);
    } else {
      this.createGenesisBlock();
      console.log('⛓️  Genesis block created');
    }
  }

  /**
   * Create the first block in the chain
   */
  createGenesisBlock() {
    const genesisBlock = new Block(0, '0', 'GENESIS', 'GENESIS', '0');
    genesisBlock.timestamp = new Date('2026-01-01T00:00:00Z').toISOString();
    genesisBlock.hash = hashBlock(genesisBlock);
    this.chain.push(genesisBlock);
    this.saveBlockToDB(genesisBlock);
  }

  /**
   * Get the last block in the chain
   */
  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  /**
   * Add a new block to the chain
   * @param {string} messageHash - SHA-256 hash of the message
   * @param {string} senderID - Sender's user ID
   * @param {string} receiverID - Receiver's user ID
   * @param {string} blockType - Type of block (default: 'MESSAGE')
   * @returns {Block} - The newly mined block
   */
  async addBlock(messageHash, senderID, receiverID, blockType = 'MESSAGE') {
    const previousBlock = this.getLatestBlock();
    const newBlock = new Block(
      previousBlock.index + 1,
      messageHash,
      senderID,
      receiverID,
      previousBlock.hash,
      blockType
    );

    newBlock.mineBlock(this.difficulty);
    this.chain.push(newBlock);
    await this.saveBlockToDB(newBlock);

    console.log(`⛏️  Block #${newBlock.index} mined [${blockType}]: ${newBlock.hash}`);
    return newBlock;
  }

  /**
   * Validate the entire blockchain integrity
   * @returns {object} - { isValid, invalidBlockIndex, reason }
   */
  validateChain() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Verify the current block's hash
      const recalculatedHash = hashBlock(currentBlock);
      if (currentBlock.hash !== recalculatedHash) {
        return {
          isValid: false,
          invalidBlockIndex: i,
          reason: `Block #${i} hash is invalid. Expected: ${recalculatedHash}, Got: ${currentBlock.hash}`,
        };
      }

      // Verify link to previous block
      if (currentBlock.previousHash !== previousBlock.hash) {
        return {
          isValid: false,
          invalidBlockIndex: i,
          reason: `Block #${i} previousHash doesn't match Block #${i - 1} hash`,
        };
      }
    }

    return { isValid: true, invalidBlockIndex: -1, reason: 'Chain is valid' };
  }

  /**
   * Find a block by its hash
   * @param {string} hash - Block hash to search for
   * @returns {Block|null}
   */
  getBlockByHash(hash) {
    return this.chain.find((block) => block.hash === hash) || null;
  }

  /**
   * Get the full chain as plain objects
   */
  getChain() {
    return this.chain.map((block) => block.toJSON());
  }

  /**
   * Persist a block to MongoDB
   */
  async saveBlockToDB(block) {
    try {
      const blockDoc = new BlockModel(block.toJSON());
      await blockDoc.save();
    } catch (error) {
      console.error('Error saving block to DB:', error.message);
    }
  }
}

// Singleton instance
const blockchain = new Blockchain();

module.exports = blockchain;

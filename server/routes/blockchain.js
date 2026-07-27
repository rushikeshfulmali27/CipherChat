const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const blockchain = require('../blockchain/Blockchain');

/**
 * GET /api/blockchain/chain
 * Get the full blockchain
 */
router.get('/chain', authMiddleware, async (req, res) => {
  try {
    const chain = blockchain.getChain();
    res.json({
      success: true,
      length: chain.length,
      difficulty: blockchain.difficulty,
      chain,
    });
  } catch (error) {
    console.error('Get chain error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching blockchain',
    });
  }
});

/**
 * GET /api/blockchain/block/:hash
 * Get a specific block by hash
 */
router.get('/block/:hash', authMiddleware, async (req, res) => {
  try {
    const block = blockchain.getBlockByHash(req.params.hash);
    if (!block) {
      return res.status(404).json({
        success: false,
        error: 'Block not found',
      });
    }
    res.json({
      success: true,
      block: block.toJSON(),
    });
  } catch (error) {
    console.error('Get block error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching block',
    });
  }
});

/**
 * GET /api/blockchain/validate
 * Validate the entire blockchain integrity
 */
router.get('/validate', authMiddleware, async (req, res) => {
  try {
    const result = blockchain.validateChain();
    res.json({
      success: true,
      totalBlocks: blockchain.chain.length,
      ...result,
    });
  } catch (error) {
    console.error('Validate chain error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error validating blockchain',
    });
  }
});

module.exports = router;

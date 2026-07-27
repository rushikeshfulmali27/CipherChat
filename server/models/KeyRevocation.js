const mongoose = require('mongoose');

const KeyRevocationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    revokedKey: {
      type: String,
      required: true,
    },
    revokedKeyFingerprint: {
      type: String,
      required: true,
    },
    newPublicKey: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: 'User-initiated key rotation',
    },
    revokedAt: {
      type: Date,
      default: Date.now,
    },
    blockIndex: {
      type: Number,
      required: true,
    },
    blockHash: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookups
KeyRevocationSchema.index({ userId: 1, revokedAt: -1 });

module.exports = mongoose.model('KeyRevocation', KeyRevocationSchema);

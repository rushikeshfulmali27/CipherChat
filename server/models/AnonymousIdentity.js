const mongoose = require('mongoose');

/**
 * AnonymousIdentity — stores ZKP commitments.
 * IMPORTANT: userId is NEVER stored in this model.
 * Only the commitment hash and derived anonymousId are stored.
 */
const AnonymousIdentitySchema = new mongoose.Schema(
  {
    commitment: {
      type: String,
      required: true,
      unique: true,
    },
    anonymousId: {
      type: String,
      required: true,
      unique: true,
    },
    blockIndex: {
      type: Number,
      required: true,
    },
    blockHash: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('AnonymousIdentity', AnonymousIdentitySchema);

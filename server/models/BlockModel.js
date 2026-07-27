const mongoose = require('mongoose');

const BlockSchema = new mongoose.Schema(
  {
    index: {
      type: Number,
      required: true,
      unique: true,
    },
    timestamp: {
      type: String,
      required: true,
    },
    messageHash: {
      type: String,
      required: true,
    },
    senderID: {
      type: String,
      required: true,
    },
    receiverID: {
      type: String,
      required: true,
    },
    previousHash: {
      type: String,
      required: true,
    },
    nonce: {
      type: Number,
      required: true,
    },
    blockType: {
      type: String,
      default: 'MESSAGE',
    },
    hash: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Block', BlockSchema);

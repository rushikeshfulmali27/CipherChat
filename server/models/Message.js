const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    senderID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    receiverID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    encryptedContent: {
      type: String,
      required: true,
    },
    encryptedAESKey: {
      type: String,
      required: true,
    },
    iv: {
      type: String,
      required: true,
    },
    messageHash: {
      type: String,
      required: true,
    },
    digitalSignature: {
      type: String,
      required: true,
    },
    blockchainHash: {
      type: String,
      required: true,
    },
    blockIndex: {
      type: Number,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    // Feature 4: Offline Message Queue status tracking
    status: {
      type: String,
      enum: ['queued', 'delivered', 'read'],
      default: 'queued',
    },
    queuedAt: {
      type: Date,
      default: Date.now,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
    // Feature: Message Self-Destruct (Time-Locked Messages)
    expiresAt: {
      type: Date,
      default: null,
    },
    isDestroyed: {
      type: Boolean,
      default: false,
    },
    destroyedAt: {
      type: Date,
      default: null,
    },
    // Feature: Anonymous Messaging with ZKP
    anonymousSenderId: {
      type: String,
      default: null,
    },
    senderDisplay: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast inbox/sent queries
MessageSchema.index({ receiverID: 1, createdAt: -1 });
MessageSchema.index({ senderID: 1, createdAt: -1 });
MessageSchema.index({ status: 1, receiverID: 1 });

module.exports = mongoose.model('Message', MessageSchema);

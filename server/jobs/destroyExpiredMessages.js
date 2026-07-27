const cron = require('node-cron');
const Message = require('../models/Message');

/**
 * Cron job: Destroy expired messages
 * Runs every hour — finds messages where isDestroyed is false
 * AND expiresAt has passed. Nullifies the encrypted content
 * but keeps the document as a tombstone (hash + metadata remain).
 */
const startDestroyJob = () => {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    const now = new Date();
    console.log(`🔥 [${now.toISOString()}] Running expired message cleanup...`);

    try {
      const result = await Message.updateMany(
        {
          isDestroyed: false,
          expiresAt: { $ne: null, $lt: now },
        },
        {
          $set: {
            encryptedContent: null,
            encryptedAESKey: null,
            iv: null,
            isDestroyed: true,
            destroyedAt: now,
          },
        }
      );

      if (result.modifiedCount > 0) {
        console.log(`🔥 Destroyed ${result.modifiedCount} expired message(s)`);
      } else {
        console.log(`🔥 No expired messages to destroy`);
      }
    } catch (error) {
      console.error('🔥 Error in destroy job:', error.message);
    }
  });

  console.log('⏰ Message self-destruct cron job scheduled (runs every hour)');
};

module.exports = { startDestroyJob };

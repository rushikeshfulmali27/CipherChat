const crypto = require('crypto');

/**
 * Hybrid encryption: AES encrypts the message, RSA encrypts the AES key.
 * This handles messages of any size (RSA alone is limited to key size - padding).
 *
 * @param {string} message - Plaintext message
 * @param {string} recipientPublicKey - PEM-encoded RSA public key
 * @returns {object} - { encryptedMessage, encryptedAESKey, iv }
 */
const encryptMessage = (message, recipientPublicKey) => {
  // Generate random AES-256 key and IV
  const aesKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(16);

  // Encrypt message with AES-256-CBC
  const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, iv);
  let encryptedMessage = cipher.update(message, 'utf8', 'hex');
  encryptedMessage += cipher.final('hex');

  // Encrypt AES key with recipient's RSA public key
  const encryptedAESKey = crypto.publicEncrypt(
    {
      key: recipientPublicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    aesKey
  );

  return {
    encryptedMessage,
    encryptedAESKey: encryptedAESKey.toString('base64'),
    iv: iv.toString('hex'),
  };
};

/**
 * Decrypt a hybrid-encrypted message
 *
 * @param {string} encryptedMessage - Hex-encoded AES-encrypted message
 * @param {string} encryptedAESKey - Base64-encoded RSA-encrypted AES key
 * @param {string} iv - Hex-encoded initialization vector
 * @param {string} recipientPrivateKey - PEM-encoded RSA private key
 * @returns {string} - Decrypted plaintext message
 */
const decryptMessage = (encryptedMessage, encryptedAESKey, iv, recipientPrivateKey) => {
  // Decrypt AES key with recipient's RSA private key
  const aesKey = crypto.privateDecrypt(
    {
      key: recipientPrivateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    Buffer.from(encryptedAESKey, 'base64')
  );

  // Decrypt message with AES key
  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    aesKey,
    Buffer.from(iv, 'hex')
  );
  let decryptedMessage = decipher.update(encryptedMessage, 'hex', 'utf8');
  decryptedMessage += decipher.final('utf8');

  return decryptedMessage;
};

module.exports = { encryptMessage, decryptMessage };

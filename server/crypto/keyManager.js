const crypto = require('crypto');

/**
 * Generate an RSA key pair (2048-bit)
 * @returns {Promise<{publicKey: string, privateKey: string}>} PEM-encoded key pair
 */
const generateKeyPair = () => {
  return new Promise((resolve, reject) => {
    crypto.generateKeyPair(
      'rsa',
      {
        modulusLength: 2048,
        publicKeyEncoding: {
          type: 'spki',
          format: 'pem',
        },
        privateKeyEncoding: {
          type: 'pkcs8',
          format: 'pem',
        },
      },
      (err, publicKey, privateKey) => {
        if (err) reject(err);
        else resolve({ publicKey, privateKey });
      }
    );
  });
};

/**
 * Encrypt a private key with a password using AES-256-CBC
 * @param {string} privateKey - PEM-encoded private key
 * @param {string} password - User's password to derive encryption key
 * @returns {string} - JSON string containing iv + encrypted data
 */
const encryptPrivateKey = (privateKey, password) => {
  const key = crypto.scryptSync(password, 'salt_for_key_derivation', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(privateKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return JSON.stringify({
    iv: iv.toString('hex'),
    data: encrypted,
  });
};

/**
 * Decrypt a private key with the user's password
 * @param {string} encryptedData - JSON string from encryptPrivateKey
 * @param {string} password - User's password
 * @returns {string} - PEM-encoded private key
 */
const decryptPrivateKey = (encryptedData, password) => {
  const { iv, data } = JSON.parse(encryptedData);
  const key = crypto.scryptSync(password, 'salt_for_key_derivation', 32);
  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    key,
    Buffer.from(iv, 'hex')
  );
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

module.exports = { generateKeyPair, encryptPrivateKey, decryptPrivateKey };

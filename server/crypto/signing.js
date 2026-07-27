const crypto = require('crypto');

/**
 * Sign data with sender's private key (RSA-SHA256)
 * @param {string} data - Data to sign (typically the message hash)
 * @param {string} privateKey - PEM-encoded RSA private key
 * @returns {string} - Base64-encoded digital signature
 */
const signData = (data, privateKey) => {
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(data);
  signer.end();
  return signer.sign(privateKey, 'base64');
};

/**
 * Verify a digital signature with sender's public key
 * @param {string} data - Original data that was signed
 * @param {string} signature - Base64-encoded digital signature
 * @param {string} publicKey - PEM-encoded RSA public key of the signer
 * @returns {boolean} - True if signature is valid
 */
const verifySignature = (data, signature, publicKey) => {
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(data);
  verifier.end();
  return verifier.verify(publicKey, signature, 'base64');
};

module.exports = { signData, verifySignature };

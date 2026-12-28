import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';

function encryptionKey() {
  const key = process.env.ADMIN_MFA_KEY;
  if (!key || !/^[\da-f]{64}$/i.test(key)) {
    throw new Error('ADMIN_MFA_KEY must contain 32 bytes encoded as hex');
  }
  return Buffer.from(key, 'hex');
}

/** @param {number} userId @param {string} secret */
function encryptSecret(userId, secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(Buffer.from(`faraideh:admin-mfa:v1:${userId}`));
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64url');
}

/** @param {number} userId @param {string} encryptedSecret */
function decryptSecret(userId, encryptedSecret) {
  const bytes = Buffer.from(encryptedSecret, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(`faraideh:admin-mfa:v1:${userId}`));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
}

/** @param {number} userId @param {string} code */
export function recoveryCodeDigest(userId, code) {
  const normalized = code.replaceAll('-', '').toLowerCase();
  if (!/^[\da-f]{32}$/.test(normalized)) return null;
  return createHash('sha256')
    .update(`faraideh:admin-recovery:v1:${userId}:${normalized}`)
    .digest('hex');
}

/** @param {number} userId @param {string} encryptedSecret @param {string} code */
export function totpCounter(userId, encryptedSecret, code) {
  const authenticator = new TOTP({
    secret: Secret.fromBase32(decryptSecret(userId, encryptedSecret)),
  });
  const timestamp = Date.now();
  const delta = authenticator.validate({ token: code, timestamp, window: 1 });
  return delta === null ? null : authenticator.counter({ timestamp }) + delta;
}

/** @param {number} userId @param {string} username */
export function generateAdminMfa(userId, username) {
  const secret = new Secret({ size: 20 });
  const authenticator = new TOTP({ issuer: 'FaraIdeh', label: username, secret });
  const recoveryCodes = Array.from({ length: 10 }, () =>
    randomBytes(16).toString('hex').match(/.{8}/g).join('-'),
  );
  return {
    setupKey: secret.base32,
    uri: authenticator.toString(),
    recoveryCodes,
    encryptedSecret: encryptSecret(userId, secret.base32),
    recoveryCodeDigests: recoveryCodes.map((code) => recoveryCodeDigest(userId, code)),
  };
}

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'node:crypto';

/**
 * Symmetric encryption for integration secrets stored in the database (AES-256-GCM).
 * The key is derived from an operator-held secret (never stored), so a database dump alone does
 * not expose API keys. Ciphertext is self-describing: `enc:v1:<iv>:<tag>:<ciphertext>` (base64).
 */
const PREFIX = 'enc:v1:';

export function deriveSecretKey(secret: string): Buffer {
  return scryptSync(secret, 'tekrem-integration-settings', 32);
}

export function encryptSecret(plaintext: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv, tag, ct].map((b) => b.toString('base64')).join(':');
}

/** Returns the plaintext, or null if the value isn't our ciphertext or the key no longer matches. */
export function decryptSecret(stored: string, key: Buffer): string | null {
  if (!stored.startsWith(PREFIX)) {
    return null;
  }
  try {
    const [ivB64, tagB64, ctB64] = stored.slice(PREFIX.length).split(':');
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivB64, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(ctB64, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return null;
  }
}

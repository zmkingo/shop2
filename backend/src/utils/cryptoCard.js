import crypto from 'crypto';
import { env } from '../config/env.js';

const IV_LENGTH = 16;

function getKey() {
  if (!env.cardAesSecret) {
    throw new Error('CARD_AES_SECRET 未配置');
  }
  return crypto.createHash('sha256').update(env.cardAesSecret).digest();
}

export function encryptCard(plainText) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptCard(cipherText) {
  const [ivHex, contentHex] = String(cipherText).split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const encrypted = Buffer.from(contentHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', getKey(), iv);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

import * as Crypto from 'expo-crypto';

// Em um sistema real o hash seria feito no servidor (ex.: bcrypt).
// Aqui usamos SHA-256 com "salt" só para não guardar a senha em texto puro.
const SALT = 'hospedaja-2026';

export function hashPassword(password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}:${password}`);
}

export function generateCode(prefix = 'HJ'): string {
  const time = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${time}-${random}`;
}

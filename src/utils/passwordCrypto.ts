const PBKDF2_ITERATIONS = 100000;

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const fromHex = (hex: string): Uint8Array => {
  const clean = hex.trim();
  const bytes = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
};

const timingSafeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

export const generateSaltHex = (byteLength = 16): string => {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Secure random generator is unavailable in this environment.');
  }
  return toHex(bytes);
};

export const hashPassword = async (
  password: string,
  existingSalt?: string
): Promise<{ hash: string; salt: string }> => {
  const salt = existingSalt || generateSaltHex(16);
  const encoder = new TextEncoder();

  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const keyMaterial = await globalThis.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await globalThis.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: fromHex(salt) as BufferSource,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    return {
      hash: `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(new Uint8Array(derivedBits))}`,
      salt
    };
  }

  throw new Error('Web Crypto API is unavailable for password hashing.');
};

export const verifyPassword = async (
  password: string,
  salt: string,
  storedHash: string
): Promise<boolean> => {
  if (!password || !salt || !storedHash) return false;
  const { hash } = await hashPassword(password, salt);
  return timingSafeEqual(hash, storedHash);
};

export const generateStrongPassword = (length = 12): string => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?';
  const all = upper + lower + digits + symbols;

  const randomBytes = new Uint32Array(length);
  globalThis.crypto.getRandomValues(randomBytes);

  const chars: string[] = [
    upper[randomBytes[0] % upper.length],
    lower[randomBytes[1] % lower.length],
    digits[randomBytes[2] % digits.length],
    symbols[randomBytes[3] % symbols.length]
  ];

  for (let i = 4; i < length; i += 1) {
    chars.push(all[randomBytes[i] % all.length]);
  }

  // Fisher-Yates shuffle using crypto.getRandomValues
  const shuffleBytes = new Uint32Array(chars.length);
  globalThis.crypto.getRandomValues(shuffleBytes);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = shuffleBytes[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
};

export const normalizeUsername = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, '.');

export const validateUsername = (value: string): string | null => {
  const normalized = normalizeUsername(value);
  if (normalized.length < 3) {
    return 'Username must be at least 3 characters.';
  }
  if (normalized.length > 32) {
    return 'Username cannot exceed 32 characters.';
  }
  if (!/^[a-z0-9._-]+$/.test(normalized)) {
    return 'Username may only contain letters, numbers, dots (.), underscores (_), and hyphens (-).';
  }
  return null;
};

export const validatePasswordStrength = (password: string): string | null => {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password cannot exceed 128 characters.';
  }
  return null;
};

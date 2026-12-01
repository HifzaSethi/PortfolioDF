const MIN_SECRET_LENGTH = 32;
const KEY_VERSION = 1;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function requireEncryptionSecret(): string {
  const secret = Deno.env.get('CHAT_KEY_ENCRYPTION_SECRET')?.trim() ?? '';
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      'Server encryption secret (CHAT_KEY_ENCRYPTION_SECRET) must be configured with at least 32 characters.'
    );
  }
  return secret;
}

async function deriveAesKey(version = KEY_VERSION): Promise<CryptoKey> {
  const secret = requireEncryptionSecret();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    'HKDF',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: textEncoder.encode(`df-chat-aes-gcm-v${version}`),
      info: textEncoder.encode('provider-api-key'),
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptApiKey(plaintextKey: string): Promise<{
  iv: string;
  ciphertext: string;
  keyVersion: number;
  last4: string;
}> {
  const trimmed = plaintextKey.trim();
  if (!trimmed) {
    throw new Error('API key cannot be empty.');
  }

  const key = await deriveAesKey(KEY_VERSION);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(trimmed)
  );

  const last4 = trimmed.length >= 4 ? trimmed.slice(-4) : trimmed;

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
    keyVersion: KEY_VERSION,
    last4,
  };
}

export async function decryptApiKey(
  ivB64: string,
  ciphertextB64: string,
  keyVersion = KEY_VERSION
): Promise<string> {
  if (!ivB64 || !ciphertextB64) {
    throw new Error('Stored key material is incomplete.');
  }
  const key = await deriveAesKey(keyVersion);
  const iv = base64ToBytes(ivB64);
  const ciphertext = base64ToBytes(ciphertextB64);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    new Uint8Array(ciphertext)
  );
  return textDecoder.decode(decryptedBuffer);
}

export async function hashIdentifier(rawValue: string): Promise<string> {
  const explicitSalt = Deno.env.get('CHAT_IP_SALT')?.trim() ?? '';
  const saltBase = explicitSalt || requireEncryptionSecret();
  const dayBucket = new Date().toISOString().slice(0, 10);
  const payload = textEncoder.encode(`${saltBase}:${dayBucket}:${rawValue}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isPrivateOrDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  // Block integer/hex/octal obfuscated IPv4 literals (e.g. 2130706433 or 0x7f000001)
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) {
    return true;
  }

  // Dotted-quad IPv4 checks
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    const c = Number(ipv4Match[3]);
    const d = Number(ipv4Match[4]);
    if ([a, b, c, d].some((n) => n > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true; // zero / private / loopback
    if (a === 169 && b === 254) return true; // link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  // IPv6 literals: block loopback, link-local (fe80::), unique local (fc/fd), IPv4-mapped
  if (host.includes(':')) {
    if (
      host.startsWith('fe80') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:') ||
      host === '::1' ||
      host === '::'
    ) {
      return true;
    }
  }

  // Require at least one dot in public DNS hostnames
  if (!host.includes('.')) return true;

  return false;
}

export function validateExternalHttpsUrl(rawUrl: string):
  | { ok: true; normalizedUrl: string }
  | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Base URL is required.' };
  }
  if (trimmed.length > 300) {
    return { ok: false, error: 'Base URL must be 300 characters or fewer.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid URL starting with https://.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Base URL must use https://.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Base URL must not contain credentials.' };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, error: 'Base URL must not contain query parameters or fragments.' };
  }
  if (isPrivateOrDisallowedHost(parsed.hostname)) {
    return { ok: false, error: 'Private, loopback, or local hostnames are not permitted.' };
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  return {
    ok: true,
    normalizedUrl: `${parsed.origin}${normalizedPath}`,
  };
}

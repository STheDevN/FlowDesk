import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit GCM nonce
const VERSION_PREFIX = "v1";

function getEncryptionKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      "ENCRYPTION_KEY is missing. Generate a 32-byte hex key with `openssl rand -hex 32`."
    );
  }

  // Accept 64-char hex or base64-encoded 32 bytes
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  const base64Buf = Buffer.from(raw, "base64");
  if (base64Buf.length === 32) {
    return base64Buf;
  }

  throw new Error(
    "ENCRYPTION_KEY must be a 64-character hex string or a base64 string decoding to 32 bytes."
  );
}

/**
 * Encrypts a sensitive string (OAuth token, refresh token, webhook URL) with AES-256-GCM.
 * Returns format: `v1:<iv_b64>:<authTag_b64>:<ciphertext_b64>`.
 */
export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${VERSION_PREFIX}:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts a secret produced by `encryptSecret`.
 * Returns `null` if input is null/empty.
 */
export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;

  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION_PREFIX) {
    throw new Error("Stored secret has an invalid or unsupported encryption format.");
  }

  const [, ivB64, tagB64, ciphertextB64] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(ciphertextB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Timing-safe string comparison to prevent timing side-channel attacks.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies an HMAC-SHA256 webhook signature (e.g., GitHub `X-Hub-Signature-256`).
 */
export function verifyHmacSha256(
  rawBody: string,
  secret: string,
  signatureHeader: string | null,
  prefix = "sha256="
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith(prefix)) return false;
  const expected =
    prefix + crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return safeEqual(expected, signatureHeader);
}

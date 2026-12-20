// Auth helpers: salted PBKDF2 password hashing, signed session cookie, and HTTP Basic auth
const COOKIE_NAME = "admin_session";
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  return process.env.AUTH_SECRET || process.env.DASHBOARD_PASS || "olive-shop-secret";
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function derivePbkdf2(password, saltBytes) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100_000, hash: "SHA-256" },
    key,
    256
  );
  return toHex(bits);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePbkdf2(password, salt);
  return `${toHex(salt)}:${hash}`;
}

export async function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(":")) return false;
  const [saltHex, expectedHash] = storedHash.split(":");
  const hash = await derivePbkdf2(password, fromHex(saltHex));
  return timingSafeEqual(hash, expectedHash);
}

async function sign(value, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return toHex(sig);
}

export async function createSessionToken(username) {
  if (!username) return null;
  const payload = `${username}:${Date.now()}`;
  const sig = await sign(payload, getSecret());
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token) {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot === -1) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const [tokenUser, issuedAtStr] = payload.split(":");
  const issuedAt = Number(issuedAtStr);
  if (!tokenUser || !Number.isFinite(issuedAt)) return false;
  if (Date.now() - issuedAt > SESSION_MAX_AGE_MS) return false;
  const expected = await sign(payload, getSecret());
  return timingSafeEqual(sig, expected);
}

export function checkAuth(header) {
  const { DASHBOARD_USER: user, DASHBOARD_PASS: pass } = process.env;
  if (!user || !pass || !header?.startsWith("Basic ")) return false;
  try {
    const [u, ...p] = atob(header.slice(6)).split(":");
    return u === user && p.join(":") === pass;
  } catch {
    return false;
  }
}

export { COOKIE_NAME };

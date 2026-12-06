import "server-only";
import {
  createCipheriv, createDecipheriv, createHmac, randomBytes,
  randomInt, scryptSync, timingSafeEqual,
} from "node:crypto";
import { sessionSecret } from "@/lib/env.server";

/* ---------------------------------------------------------------- hashing --
   scrypt rather than bcrypt: it is in Node's standard library, so there is no
   native module to compile and nothing to go wrong on a serverless build. */

const SCRYPT_N = 16384, SCRYPT_R = 8, SCRYPT_P = 1, KEYLEN = 32;

export function hashSecret(plain: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(plain.normalize("NFKC"), salt, KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
  return ["scrypt", SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export function verifySecret(plain: string, stored: string): boolean {
  try {
    const [scheme, n, r, p, salt, key] = stored.split("$");
    if (scheme !== "scrypt") return false;
    const want = Buffer.from(key, "base64url");
    const got = scryptSync(plain.normalize("NFKC"), Buffer.from(salt, "base64url"), want.length, {
      N: Number(n), r: Number(r), p: Number(p),
    });
    return want.length === got.length && timingSafeEqual(want, got);
  } catch {
    return false;
  }
}

function derive(purpose: string): Buffer {
  return createHmac("sha256", Buffer.from(sessionSecret(), "utf8")).update(purpose).digest();
}

/* A deterministic hash, so a code can be found by index instead of
   scrypt-comparing every row. Keyed with SESSION_SECRET, so the digest on its
   own is useless to anyone who only has the database. */
export function lookupHash(plain: string): string {
  return createHmac("sha256", derive("code-lookup")).update(plain.normalize("NFKC")).digest("base64url");
}

/* ------------------------------------------------------------ sealed text --
   Lets the board read a reference code back out to resend it, while the
   database on its own is still not enough to sign in as somebody. */

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", derive("seal"), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), body.toString("base64url"), c.getAuthTag().toString("base64url")].join(".");
}

export function unseal(sealed: string): string | null {
  try {
    const [v, iv, body, tag] = sealed.split(".");
    if (v !== "v1") return null;
    const d = createDecipheriv("aes-256-gcm", derive("seal"), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(body, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------------- codes --
   No I, O, 0, 1 or L: these get read aloud, written on paper, and typed back
   in by someone standing at a door. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function randomCodeBody(len = 5): string {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/* ---------------------------------------------------------------- tokens --
   Signed, expiring cookie payloads. Not JWT: there is no third party to
   interoperate with, and a short HMAC is easier to be sure about. */

export function signToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = createHmac("sha256", derive("session")).update(data).digest("base64url");
  return data + "." + sig;
}

export function readToken<T = Record<string, unknown>>(token: string | undefined): (T & { exp: number }) | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const want = createHmac("sha256", derive("session")).update(data).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const body = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (typeof body.exp !== "number" || body.exp < Math.floor(Date.now() / 1000)) return null;
    return body;
  } catch {
    return null;
  }
}

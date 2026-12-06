// Password gate for /go/mentor. The password lives only in the MENTOR_PASSWORD
// environment variable, set by the owner in Vercel; it is never in the repo.
// A session is a signed, httpOnly cookie: "<expiry ms>.<HMAC-SHA256>" keyed from
// the password, so changing the password ends every session. Fails closed.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const PASSWORD_ENV = "MENTOR_PASSWORD";
export const ICS_URL_ENV = "MENTOR_ICS_URL";
export const COOKIE_NAME = "mentor_session";
export const COOKIE_PATH = "/go/mentor";
export const SESSION_MS = 12 * 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 12;

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest();
const keyFor = (password: string) => sha(`mens-mentor-v1|${password}`);
const sign = (password: string, exp: number) => createHmac("sha256", keyFor(password)).update(`mentor|${exp}`).digest("base64url");

/** The configured password, or null when it is missing or too short (the gate then stays shut). */
export function configuredPassword(env: Record<string, string | undefined> = process.env): string | null {
  const p = env[PASSWORD_ENV];
  return p && p.length >= MIN_PASSWORD_LENGTH ? p : null;
}

/** Constant-time comparison of a typed password against the configured one. */
export function passwordMatches(input: unknown, password: string | null): boolean {
  if (!password || typeof input !== "string" || !input) return false;
  return timingSafeEqual(sha(input), sha(password));
}

export function issueSession(password: string, now = Date.now()): string {
  const exp = now + SESSION_MS;
  return `${exp}.${sign(password, exp)}`;
}

export function verifySession(cookie: string | undefined, password: string | null, now = Date.now()): boolean {
  if (!cookie || !password) return false;
  const m = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(cookie);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > now) || exp - now > SESSION_MS) return false;
  const want = Buffer.from(sign(password, exp)), got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got);
}

export const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: COOKIE_PATH,
  maxAge: maxAgeSeconds,
});

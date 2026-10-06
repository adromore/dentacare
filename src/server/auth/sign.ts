import crypto from "node:crypto";

function secret() {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return "dev-only-insecure-session-secret";
}

function mac(data: string) {
  return crypto.createHmac("sha256", secret()).update(data).digest("base64url");
}

/** Tamper-proof cookie value: base64url(JSON payload with exp) + "." + HMAC. */
export function signValue(payload: object, maxAgeSec: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + maxAgeSec })).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function verifyValue<T>(token: string | undefined | null): T | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = mac(body);
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp?: number };
    if (!data.exp || data.exp < Date.now() / 1000) return null;
    return data;
  } catch {
    return null;
  }
}

export function randomToken(bytes = 18) {
  return crypto.randomBytes(bytes).toString("base64url");
}

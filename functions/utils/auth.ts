import type { Env } from "../env";

export const ADMIN_COOKIE_NAME = "aleja_admin_session";
export const SESSION_MAX_AGE_SECONDS = 86_400; // 24 horas

export interface AdminSession {
  email: string;
  iat: number;
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string, usages: ("sign" | "verify")[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

/**
 * Comparación en tiempo constante usando digest SHA-256 de longitud fija (32 bytes)
 * para evitar filtración de longitud o posición del primer byte distinto.
 */
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);

  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
  env: Pick<Env, "ADMIN_EMAIL" | "ADMIN_PASSWORD">,
): Promise<boolean> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return false;
  }

  const normalizedInputEmail = email.trim().toLowerCase();
  const normalizedEnvEmail = env.ADMIN_EMAIL.trim().toLowerCase();

  const [emailMatches, passwordMatches] = await Promise.all([
    timingSafeEqual(normalizedInputEmail, normalizedEnvEmail),
    timingSafeEqual(password, env.ADMIN_PASSWORD),
  ]);

  return emailMatches && passwordMatches;
}

export async function createSessionToken(email: string, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSession = {
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };

  const encodedPayload = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(encodedPayload));
  const encodedSignature = bytesToBase64Url(new Uint8Array(signature));

  return `${encodedPayload}.${encodedSignature}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
): Promise<AdminSession | null> {
  if (!token || !secret) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  const [encodedPayload, encodedSignature] = parts;
  const signatureBytes = base64UrlToBytes(encodedSignature);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!signatureBytes || !payloadBytes) {
    return null;
  }

  const key = await importHmacKey(secret, ["verify"]);
  const isValid = await crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes,
    encoder.encode(encodedPayload),
  );
  if (!isValid) {
    return null;
  }

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as Partial<AdminSession>;
    const now = Math.floor(Date.now() / 1000);

    if (
      typeof parsed.email !== "string" ||
      typeof parsed.iat !== "number" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= now
    ) {
      return null;
    }

    return {
      email: parsed.email,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function getCookieValue(request: Request, cookieName: string): string | null {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) {
    return null;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === cookieName) {
      return pair.slice(eqIndex + 1).trim();
    }
  }
  return null;
}

export function buildSessionCookie(token: string): string {
  return `${ADMIN_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}`;
}

export function buildClearSessionCookie(): string {
  return `${ADMIN_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export async function requireAdmin(
  request: Request,
  env: Pick<Env, "ADMIN_EMAIL" | "ADMIN_SESSION_SECRET">,
): Promise<AdminSession | null> {
  if (!env.ADMIN_SESSION_SECRET || !env.ADMIN_EMAIL) {
    return null;
  }

  const token = getCookieValue(request, ADMIN_COOKIE_NAME);
  if (!token) {
    return null;
  }

  const session = await verifySessionToken(token, env.ADMIN_SESSION_SECRET);
  if (!session) {
    return null;
  }

  const emailStillMatches = await timingSafeEqual(
    session.email.trim().toLowerCase(),
    env.ADMIN_EMAIL.trim().toLowerCase(),
  );
  return emailStillMatches ? session : null;
}

export function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

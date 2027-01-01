import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "anime_admin_session";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const isDevelopment = process.env.NODE_ENV !== "production";

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.NEXT_AUTH_SECRET || (isDevelopment ? "anime-tons-local-admin-secret" : "");
}

function signature(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function adminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || (isDevelopment ? "admin" : ""),
    password: process.env.ADMIN_PASSWORD || (isDevelopment ? "admin123" : ""),
  };
}

export function createAdminToken(username) {
  const secret = sessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET belum dikonfigurasi");
  const payload = Buffer.from(JSON.stringify({ username, exp: Date.now() + SESSION_DURATION_SECONDS * 1000 })).toString("base64url");
  return `${payload}.${signature(payload, secret)}`;
}

export function verifyAdminToken(token) {
  const secret = sessionSecret();
  if (!secret || !token) return null;
  const [payload, suppliedSignature] = String(token).split(".");
  if (!payload || !suppliedSignature) return null;
  const expectedSignature = signature(payload, secret);
  if (!safeEqual(suppliedSignature, expectedSignature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.username || !data.exp || data.exp < Date.now()) return null;
    return { username: data.username };
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export async function isAdminAuthenticated() {
  return Boolean(await getAdminSession());
}

export const adminCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DURATION_SECONDS,
};

export function credentialsMatch(username, password) {
  const credentials = adminCredentials();
  if (!credentials.username || !credentials.password) return false;
  return safeEqual(username, credentials.username) && safeEqual(password, credentials.password);
}

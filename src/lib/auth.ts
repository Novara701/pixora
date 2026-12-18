import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { type User } from "@/types";
import { repo } from "@/lib/db";

const SESSION_COOKIE = "pixora_session";
const JWT_SECRET = process.env.JWT_SECRET || "pixora-dev-secret-change-in-production";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

function base64Url(data: string | Buffer): string {
  return Buffer.from(data)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function signJwt(payload: object): string {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64Url(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const signature = base64Url(
    createHmac("sha256", JWT_SECRET).update(signingInput).digest(),
  );
  return `${signingInput}.${signature}`;
}

function verifyJwt<T extends { exp?: number } = Record<string, unknown>>(token: string): T | null {
  try {
    const [headerB64, bodyB64, sigB64] = token.split(".");
    if (!headerB64 || !bodyB64 || !sigB64) return null;
    const signingInput = `${headerB64}.${bodyB64}`;
    const expected = createHmac("sha256", JWT_SECRET).update(signingInput).digest();
    const provided = Buffer.from(sigB64.replace(/-/g, "+").replace(/_/g, "/"), "base64");
    if (!timingSafeEqual(expected, provided)) return null;
    const body = Buffer.from(bodyB64.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    const payload = JSON.parse(body) as T;
    if (payload.exp && Date.now() >= payload.exp * 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSessionToken(user: User): string {
  return signJwt({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  });
}

export async function getSession(): Promise<{ user: User } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyJwt<{ sub: string; exp?: number }>(token);
  if (!payload) return null;
  const user = await repo.users.findById(payload.sub);
  if (!user) return null;
  return { user };
}

export async function requireUser(): Promise<User> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated");
  }
  return session.user;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function hashPassword(password: string): string {
  return createHmac("sha256", JWT_SECRET).update(password).digest("hex");
}

export function comparePassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function isAdmin(user: User): boolean {
  return user.role === "admin";
}

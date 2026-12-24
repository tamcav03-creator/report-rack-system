import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "report_rack_admin_session";
const DEFAULT_ADMIN_PASSWORD = "admin2569";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function isUsingDefaultAdminPassword(): boolean {
  return !process.env.ADMIN_PASSWORD?.trim();
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || DEFAULT_ADMIN_PASSWORD;
}

function getSigningKey(): Buffer {
  const rawSecret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    `report-rack-hmac::${getAdminPassword()}`;
  return crypto.createHash("sha256").update(rawSecret).digest();
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate) return false;
  return safeEqual(candidate.trim(), getAdminPassword());
}

export function createAdminSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `admin.${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [role, expStr, nonce, sig] = parts;
  if (role !== "admin" || !expStr || !nonce || !sig) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${role}.${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("hex");

  return safeEqual(sig, expectedSig);
}

export async function isAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function requireAdmin(): Promise<NextResponse | null> {
  const ok = await isAdminSession();
  if (!ok) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบเท่านั้น กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ" },
      { status: 401 }
    );
  }
  return null;
}

export function attachAdminCookie(response: NextResponse): NextResponse {
  const token = createAdminSessionToken();
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearAdminCookie(response: NextResponse): NextResponse {
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

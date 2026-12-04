import crypto from "crypto";
import { cookies } from "next/headers";
import {
    safeTimingEqualHex,
    safeTimingEqualText,
    shouldUseSecureCookie,
} from "@/lib/session-security";

const COOKIE_NAME = "admin_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari (detik)

export function getAdminSecret(): string | null {
    const secret = process.env.ADMIN_PASSWORD;
    return secret && secret.length > 0 ? secret : null;
}

/**
 * Memverifikasi password admin menggunakan perbandingan waktu konstan.
 */
export function verifyAdminPassword(password: string): {
    valid: boolean;
    misconfigured: boolean;
} {
    const expected = getAdminSecret();
    if (!expected) {
        return { valid: false, misconfigured: true };
    }
    return {
        valid: safeTimingEqualText(password, expected),
        misconfigured: false,
    };
}

/**
 * Membuat token sesi terenkripsi dengan HMAC SHA-256.
 */
export function generateSessionToken(): string {
    const secret = getAdminSecret();
    if (!secret) {
        throw new Error("ADMIN_PASSWORD belum dikonfigurasi pada environment server.");
    }
    const timestamp = Date.now().toString();
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(`admin:${timestamp}`);
    const signature = hmac.digest("hex");
    return `${timestamp}.${signature}`;
}

/**
 * Memverifikasi integritas dan masa berlaku token sesi admin.
 */
export function verifySessionToken(token: string | undefined): boolean {
    if (!token) return false;

    const secret = getAdminSecret();
    if (!secret) return false;

    const parts = token.split(".");
    if (parts.length !== 2) return false;

    const [timestampStr, signature] = parts;
    if (!timestampStr || !signature || !/^\d+$/.test(timestampStr)) {
        return false;
    }

    const timestamp = Number.parseInt(timestampStr, 10);
    if (!Number.isFinite(timestamp)) return false;

    // Cek kedaluwarsa (7 hari) dan toleransi skew jam 60 detik
    const now = Date.now();
    if (now - timestamp > SESSION_MAX_AGE * 1000 || timestamp > now + 60_000) {
        return false;
    }

    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(`admin:${timestampStr}`);
    const expectedSignature = hmac.digest("hex");

    return safeTimingEqualHex(signature, expectedSignature);
}

/**
 * Memeriksa apakah request saat ini memiliki sesi admin aktif.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(COOKIE_NAME)?.value;
    return verifySessionToken(sessionToken);
}

/**
 * Menyimpan sesi admin ke dalam cookie HTTP-only.
 */
export async function setAdminSession(): Promise<void> {
    const token = generateSessionToken();
    const cookieStore = await cookies();
    const secure = await shouldUseSecureCookie();

    cookieStore.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

/**
 * Menghapus sesi admin dari cookie.
 */
export async function clearAdminSession(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(COOKIE_NAME);
}

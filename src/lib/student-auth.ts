import crypto from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { safeTimingEqualHex, shouldUseSecureCookie } from "@/lib/session-security";

const scryptAsync = promisify(crypto.scrypt) as (
    password: string | Buffer,
    salt: string | Buffer,
    keylen: number
) => Promise<Buffer>;

const STUDENT_COOKIE_NAME = "if04_student_session";
const STUDENT_SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 hari

export function getStudentSessionSecret(): string | null {
    const secret = process.env.STUDENT_SESSION_SECRET || process.env.ADMIN_PASSWORD;
    return secret && secret.length > 0 ? secret : null;
}

/**
 * Meng-hash PIN 4-6 angka dengan scrypt asinkron + random salt 16-byte.
 */
export async function hashStudentPin(pin: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = await scryptAsync(pin, salt, 32);
    return `${salt}:${derived.toString("hex")}`;
}

/**
 * Memverifikasi PIN terhadap hash tersimpan dengan perbandingan waktu konstan.
 */
export async function verifyStudentPin(pin: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split(":");
    if (parts.length !== 2) return false;
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) return false;

    try {
        const derived = await scryptAsync(pin, salt, 32);
        const expected = Buffer.from(expectedHex, "hex");
        if (derived.length === 0 || derived.length !== expected.length) return false;

        return crypto.timingSafeEqual(derived, expected);
    } catch {
        return false;
    }
}

export function generateStudentSessionToken(studentId: string): string {
    const secret = getStudentSessionSecret();
    if (!secret) {
        throw new Error("Secret sesi mahasiswa belum dikonfigurasi pada environment server.");
    }
    const timestamp = Date.now().toString();
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(`student:${studentId}:${timestamp}`);
    const signature = hmac.digest("hex");
    return `${studentId}.${timestamp}.${signature}`;
}

export function verifyStudentSessionToken(token: string | undefined): string | null {
    if (!token) return null;

    const secret = getStudentSessionSecret();
    if (!secret) return null;

    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [studentId, timestampStr, signature] = parts;
    if (!studentId || !timestampStr || !signature || !/^\d+$/.test(timestampStr)) {
        return null;
    }

    const timestamp = Number.parseInt(timestampStr, 10);
    if (!Number.isFinite(timestamp)) return null;

    const now = Date.now();
    if (now - timestamp > STUDENT_SESSION_MAX_AGE * 1000 || timestamp > now + 60_000) {
        return null;
    }

    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(`student:${studentId}:${timestampStr}`);
    const expectedSignature = hmac.digest("hex");

    if (!safeTimingEqualHex(signature, expectedSignature)) {
        return null;
    }

    return studentId;
}

export async function getStudentIdFromSession(): Promise<string | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(STUDENT_COOKIE_NAME)?.value;
    return verifyStudentSessionToken(token);
}

export async function setStudentSession(studentId: string): Promise<void> {
    const token = generateStudentSessionToken(studentId);
    const cookieStore = await cookies();
    const secure = await shouldUseSecureCookie();

    cookieStore.set(STUDENT_COOKIE_NAME, token, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: STUDENT_SESSION_MAX_AGE,
    });
}

export async function clearStudentSession(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(STUDENT_COOKIE_NAME);
}

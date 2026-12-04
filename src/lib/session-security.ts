import crypto from "crypto";
import { headers } from "next/headers";

/**
 * Menentukan apakah cookie sesi harus memakai atribut `Secure`.
 * Menghormati reverse proxy (`x-forwarded-proto`) dan mengizinkan localhost HTTP.
 */
export async function shouldUseSecureCookie(): Promise<boolean> {
    if (process.env.NODE_ENV !== "production") return false;
    try {
        const hdrs = await headers();
        const proto = hdrs.get("x-forwarded-proto");
        if (proto) {
            return proto.split(",")[0].trim().toLowerCase() === "https";
        }
        const host = hdrs.get("host") || "";
        if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
            return false;
        }
    } catch {
        // Fallback aman di production non-localhost
    }
    return true;
}

/**
 * Membandingkan dua string hex tanda tangan HMAC dalam waktu konstan
 * dengan validasi format hex dan panjang buffer terlebih dahulu.
 */
export function safeTimingEqualHex(actualHex: string, expectedHex: string): boolean {
    if (!actualHex || !expectedHex) return false;
    if (!/^[0-9a-f]+$/i.test(actualHex) || !/^[0-9a-f]+$/i.test(expectedHex)) {
        return false;
    }
    if (actualHex.length !== expectedHex.length) {
        return false;
    }

    try {
        const actualBuf = Buffer.from(actualHex, "hex");
        const expectedBuf = Buffer.from(expectedHex, "hex");
        if (actualBuf.length === 0 || actualBuf.length !== expectedBuf.length) {
            return false;
        }
        return crypto.timingSafeEqual(actualBuf, expectedBuf);
    } catch {
        return false;
    }
}

/**
 * Membandingkan dua string teks (mis. password) dalam waktu konstan via digest SHA-256.
 */
export function safeTimingEqualText(input: string, expected: string): boolean {
    const inputHash = crypto.createHash("sha256").update(input, "utf8").digest();
    const expectedHash = crypto.createHash("sha256").update(expected, "utf8").digest();
    return crypto.timingSafeEqual(inputHash, expectedHash);
}

"use server";

import {
    clearAdminSession,
    isAdminAuthenticated,
    setAdminSession,
    verifyAdminPassword,
} from "@/lib/auth";
import {
    clearRateLimit,
    getClientRateLimitIp,
    isRateLimited,
    recordFailedAttempt,
} from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

const ADMIN_MAX_ATTEMPTS = 6;
const ADMIN_RATE_WINDOW_MS = 10 * 60 * 1000;

export async function loginAdmin(password: string): Promise<{ success: boolean; error?: string }> {
    if (!password || password.trim() === "") {
        return { success: false, error: "Password tidak boleh kosong" };
    }

    const ip = await getClientRateLimitIp();
    const rateKey = `admin-login:${ip}`;
    const limitStatus = isRateLimited(rateKey, ADMIN_MAX_ATTEMPTS);
    if (limitStatus.limited) {
        return {
            success: false,
            error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${limitStatus.retryAfterSec} detik.`,
        };
    }

    const verification = verifyAdminPassword(password);
    if (verification.misconfigured) {
        return {
            success: false,
            error: "Konfigurasi ADMIN_PASSWORD pada server belum diatur.",
        };
    }

    if (!verification.valid) {
        recordFailedAttempt(rateKey, ADMIN_RATE_WINDOW_MS);
        return { success: false, error: "Password admin salah. Silakan coba lagi." };
    }

    clearRateLimit(rateKey);
    await setAdminSession();
    revalidatePath("/admin");
    return { success: true };
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
    await clearAdminSession();
    revalidatePath("/admin");
    revalidatePath("/admin/login");
    return { success: true };
}

export async function checkAdminSession(): Promise<boolean> {
    return await isAdminAuthenticated();
}

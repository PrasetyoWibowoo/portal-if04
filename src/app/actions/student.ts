"use server";

import { Prisma } from "@prisma/client";
import { prisma, withDbRetry } from "@/lib/prisma";
import { revalidatePortalRoutes } from "@/lib/portal-revalidate";
import {
    clearRateLimit,
    getClientRateLimitIp,
    isRateLimited,
    recordFailedAttempt,
} from "@/lib/rate-limit";
import {
    clearStudentSession,
    getStudentIdFromSession,
    getStudentSessionSecret,
    hashStudentPin,
    setStudentSession,
    verifyStudentPin,
} from "@/lib/student-auth";

export interface StudentProfileDTO {
    id: string;
    displayName: string;
    progressMap: Record<string, boolean>;
}

const STUDENT_MAX_ATTEMPTS = 8;
const STUDENT_RATE_WINDOW_MS = 10 * 60 * 1000;

function normalizeDisplayName(raw: string): string {
    return raw.trim().replace(/\s+/g, " ");
}

function validateNameAndPin(name: string, pin: string): string | null {
    const cleanName = normalizeDisplayName(name);
    if (cleanName.length < 2 || cleanName.length > 40) {
        return "Nama harus terdiri dari 2 sampai 40 karakter.";
    }
    if (!/^\d{4,6}$/.test(pin.trim())) {
        return "PIN harus terdiri dari 4 sampai 6 angka.";
    }
    return null;
}

export async function getCurrentStudentSession(): Promise<StudentProfileDTO | null> {
    try {
        const studentId = await getStudentIdFromSession();
        if (!studentId) return null;

        const student = await withDbRetry(() =>
            prisma.student.findUnique({
                where: { id: studentId },
                select: {
                    id: true,
                    displayName: true,
                    progress: {
                        select: {
                            taskId: true,
                            isCompleted: true,
                        },
                    },
                },
            })
        );

        if (!student) return null;

        const progressMap: Record<string, boolean> = {};
        for (const item of student.progress) {
            progressMap[item.taskId] = item.isCompleted;
        }

        return {
            id: student.id,
            displayName: student.displayName,
            progressMap,
        };
    } catch (error) {
        console.error("Gagal membaca sesi mahasiswa:", error);
        return null;
    }
}

export async function loginOrRegisterStudent(input: {
    mode: "login" | "register";
    name: string;
    pin: string;
}): Promise<{
    success: boolean;
    code?: "EXISTS" | "NOT_FOUND" | "INVALID_PIN" | "VALIDATION" | "RATE_LIMITED" | "SERVER_ERROR";
    error?: string;
    student?: StudentProfileDTO;
}> {
    if (!getStudentSessionSecret()) {
        return {
            success: false,
            code: "SERVER_ERROR",
            error: "Konfigurasi keamanan sesi server belum lengkap.",
        };
    }

    const validationError = validateNameAndPin(input.name, input.pin);
    if (validationError) {
        return { success: false, code: "VALIDATION", error: validationError };
    }

    const displayName = normalizeDisplayName(input.name);
    const nameKey = displayName.toLowerCase();
    const pin = input.pin.trim();

    const ip = await getClientRateLimitIp();
    const ipRateKey = `student-auth-ip:${ip}`;
    const accountRateKey = `student-auth-acc:${ip}:${nameKey}`;

    const ipLimit = isRateLimited(ipRateKey, STUDENT_MAX_ATTEMPTS * 2);
    const accountLimit = isRateLimited(accountRateKey, STUDENT_MAX_ATTEMPTS);
    if (ipLimit.limited || accountLimit.limited) {
        const waitSec = Math.max(ipLimit.retryAfterSec, accountLimit.retryAfterSec);
        return {
            success: false,
            code: "RATE_LIMITED",
            error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${waitSec} detik.`,
        };
    }

    try {
        if (input.mode === "register") {
            const existing = await prisma.student.findUnique({
                where: { nameKey },
                select: { id: true },
            });

            if (existing) {
                return {
                    success: false,
                    code: "EXISTS",
                    error: "Nama ini sudah terdaftar. Beralih ke tab Masuk lalu masukkan PIN Anda.",
                };
            }

            const pinHash = await hashStudentPin(pin);
            const created = await prisma.student.create({
                data: {
                    nameKey,
                    displayName,
                    pinHash,
                },
                select: {
                    id: true,
                    displayName: true,
                },
            });

            clearRateLimit(accountRateKey);
            await setStudentSession(created.id);
            revalidatePortalRoutes();

            return {
                success: true,
                student: {
                    id: created.id,
                    displayName: created.displayName,
                    progressMap: {},
                },
            };
        }

        const existingStudent = await prisma.student.findUnique({
            where: { nameKey },
            select: {
                id: true,
                displayName: true,
                pinHash: true,
                progress: {
                    select: {
                        taskId: true,
                        isCompleted: true,
                    },
                },
            },
        });

        if (!existingStudent) {
            recordFailedAttempt(ipRateKey, STUDENT_RATE_WINDOW_MS);
            return {
                success: false,
                code: "NOT_FOUND",
                error: "Nama belum terdaftar. Beralih ke tab Buat Profil untuk mendaftar.",
            };
        }

        const pinValid = await verifyStudentPin(pin, existingStudent.pinHash);
        if (!pinValid) {
            recordFailedAttempt(ipRateKey, STUDENT_RATE_WINDOW_MS);
            recordFailedAttempt(accountRateKey, STUDENT_RATE_WINDOW_MS);
            return {
                success: false,
                code: "INVALID_PIN",
                error: "PIN salah. Silakan periksa kembali PIN Anda.",
            };
        }

        clearRateLimit(accountRateKey);
        await setStudentSession(existingStudent.id);
        revalidatePortalRoutes();

        const progressMap: Record<string, boolean> = {};
        for (const item of existingStudent.progress) {
            progressMap[item.taskId] = item.isCompleted;
        }

        return {
            success: true,
            student: {
                id: existingStudent.id,
                displayName: existingStudent.displayName,
                progressMap,
            },
        };
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return {
                success: false,
                code: "EXISTS",
                error: "Nama ini baru saja didaftarkan. Beralih ke tab Masuk lalu masukkan PIN Anda.",
            };
        }
        console.error("Gagal memproses akun mahasiswa:", error);
        return {
            success: false,
            code: "SERVER_ERROR",
            error: "Terjadi kendala server saat memproses profil. Coba lagi.",
        };
    }
}

export async function toggleStudentTaskProgress(
    taskId: string,
    isCompleted: boolean
): Promise<{
    success: boolean;
    error?: string;
}> {
    if (!taskId?.trim()) {
        return {
            success: false,
            error: "ID tugas tidak valid.",
        };
    }

    const studentId = await getStudentIdFromSession();
    if (!studentId) {
        return {
            success: false,
            error: "Sesi belum aktif. Masuk dengan Nama dan PIN untuk menyimpan progres.",
        };
    }

    try {
        await prisma.studentTaskProgress.upsert({
            where: {
                studentId_taskId: {
                    studentId,
                    taskId,
                },
            },
            create: {
                studentId,
                taskId,
                isCompleted,
            },
            update: {
                isCompleted,
            },
        });

        revalidatePortalRoutes();
        return { success: true };
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
            return {
                success: false,
                error: "Tugas tidak ditemukan atau sudah dihapus oleh admin.",
            };
        }
        console.error("Gagal menyimpan progres tugas mahasiswa:", error);
        return {
            success: false,
            error: "Gagal menyimpan status tugas ke database server.",
        };
    }
}

export async function logoutStudent(): Promise<{ success: boolean }> {
    await clearStudentSession();
    revalidatePortalRoutes();
    return { success: true };
}

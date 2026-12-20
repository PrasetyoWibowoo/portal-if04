import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

const cachedPrisma =
    globalForPrisma.prisma &&
    "student" in globalForPrisma.prisma &&
    "studentTaskProgress" in globalForPrisma.prisma
        ? globalForPrisma.prisma
        : undefined;

export const prisma =
    cachedPrisma ??
    new PrismaClient({
        log:
            process.env.NODE_ENV === "development"
                ? ["query", "error", "warn"]
                : ["error"],
    });

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}

const TRANSIENT_DB_PATTERNS = [
    "57P01",
    "E57P01",
    "terminating connection",
    "Connection closed",
    "Server has closed the connection",
    "Can't reach database server",
    "Timed out fetching a new connection",
    "P1001",
    "P1017",
];

function isTransientDbError(error: unknown): boolean {
    if (!error) return false;
    const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error);
    return TRANSIENT_DB_PATTERNS.some((pattern) => msg.includes(pattern));
}

/**
 * Menjalankan query database dengan percobaan ulang singkat untuk menangani
 * jeda bangun otomatis (auto-suspend) pada database cloud seperti Neon.
 */
export async function withDbRetry<T>(
    operation: () => Promise<T>,
    maxRetries = 2
): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await operation();
        } catch (error) {
            lastError = error;
            if (attempt < maxRetries && isTransientDbError(error)) {
                await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
                continue;
            }
            throw error;
        }
    }
    throw lastError;
}

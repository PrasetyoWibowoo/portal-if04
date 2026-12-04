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

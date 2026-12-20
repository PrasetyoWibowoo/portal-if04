"use server";

import { isAdminAuthenticated } from "@/lib/auth";
import { prisma, withDbRetry } from "@/lib/prisma";
import { revalidatePortalRoutes } from "@/lib/portal-revalidate";
import { parseTimeToMinutes } from "@/lib/schedule-utils";

export interface ScheduleInput {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    courseName: string;
    room: string;
    lecturer?: string | null;
}

const TIME_FORMAT_REGEX = /^([01]?\d|2[0-3]):[0-5]\d$/;

function validateScheduleInput(input: ScheduleInput): string | null {
    if (
        !input.courseName?.trim() ||
        !input.room?.trim() ||
        !input.startTime?.trim() ||
        !input.endTime?.trim()
    ) {
        return "Semua kolom wajib harus diisi dengan benar.";
    }

    if (!Number.isInteger(input.dayOfWeek) || input.dayOfWeek < 1 || input.dayOfWeek > 7) {
        return "Hari kuliah tidak valid (1-7).";
    }

    const start = input.startTime.trim();
    const end = input.endTime.trim();
    if (!TIME_FORMAT_REGEX.test(start) || !TIME_FORMAT_REGEX.test(end)) {
        return "Format jam harus HH:MM (contoh: 08:00).";
    }

    if (parseTimeToMinutes(end) <= parseTimeToMinutes(start)) {
        return "Jam selesai harus lebih lambat daripada jam mulai.";
    }

    return null;
}

function normalizeSchedulePayload(input: ScheduleInput) {
    return {
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime.trim(),
        endTime: input.endTime.trim(),
        courseName: input.courseName.trim(),
        room: input.room.trim(),
        lecturer: input.lecturer?.trim() || null,
    };
}

export async function getSchedules() {
    try {
        const schedules = await withDbRetry(() =>
            prisma.schedule.findMany({
                orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
            })
        );
        return { success: true, data: schedules };
    } catch (error) {
        console.error("Gagal mengambil jadwal kuliah:", error);
        return {
            success: false,
            error: "Gagal memuat jadwal dari database.",
            data: [],
        };
    }
}

export async function createSchedule(input: ScheduleInput) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    const validationError = validateScheduleInput(input);
    if (validationError) {
        return { success: false, error: validationError };
    }

    try {
        const schedule = await prisma.schedule.create({
            data: normalizeSchedulePayload(input),
        });

        revalidatePortalRoutes(true);
        return { success: true, data: schedule };
    } catch (error) {
        console.error("Gagal membuat jadwal baru:", error);
        return { success: false, error: "Terjadi kesalahan sistem saat menyimpan jadwal." };
    }
}

export async function updateSchedule(id: string, input: ScheduleInput) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (!id?.trim()) {
        return { success: false, error: "ID jadwal tidak valid." };
    }

    const validationError = validateScheduleInput(input);
    if (validationError) {
        return { success: false, error: validationError };
    }

    try {
        const schedule = await prisma.schedule.update({
            where: { id },
            data: normalizeSchedulePayload(input),
        });

        revalidatePortalRoutes(true);
        return { success: true, data: schedule };
    } catch (error) {
        console.error("Gagal memperbarui jadwal:", error);
        return { success: false, error: "Terjadi kesalahan sistem saat memperbarui jadwal." };
    }
}

export async function deleteSchedule(id: string) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (!id?.trim()) {
        return { success: false, error: "ID jadwal tidak valid." };
    }

    try {
        await prisma.schedule.delete({
            where: { id },
        });

        revalidatePortalRoutes(true);
        return { success: true };
    } catch (error) {
        console.error("Gagal menghapus jadwal:", error);
        return { success: false, error: "Gagal menghapus jadwal dari database." };
    }
}

"use server";

import { isAdminAuthenticated } from "@/lib/auth";
import { prisma, withDbRetry } from "@/lib/prisma";
import { revalidatePortalRoutes } from "@/lib/portal-revalidate";
import { LMS_SUBMISSION_URL } from "@/lib/schedule-utils";

export interface TaskInput {
    courseName: string;
    title: string;
    description: string;
    deadline: string; // ISO string format
    submissionUrl?: string | null;
}

export async function getTasks(filter: "all" | "active" | "completed" = "all") {
    try {
        const whereClause =
            filter === "active"
                ? { isCompleted: false }
                : filter === "completed"
                    ? { isCompleted: true }
                    : {};

        const tasks = await withDbRetry(() =>
            prisma.task.findMany({
                where: whereClause,
                orderBy: { deadline: "asc" },
            })
        );
        return { success: true, data: tasks };
    } catch (error) {
        console.error("Gagal mengambil daftar tugas:", error);
        return {
            success: false,
            error: "Gagal memuat tugas dari database.",
            data: [],
        };
    }
}

export async function createTask(input: TaskInput) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (
        !input.courseName?.trim() ||
        !input.title?.trim() ||
        !input.description?.trim() ||
        !input.deadline
    ) {
        return { success: false, error: "Semua kolom wajib tugas harus diisi lengkap." };
    }

    const deadlineDate = new Date(input.deadline);
    if (isNaN(deadlineDate.getTime())) {
        return { success: false, error: "Format tanggal dan waktu deadline tidak valid." };
    }

    try {
        const task = await prisma.task.create({
            data: {
                courseName: input.courseName.trim(),
                title: input.title.trim(),
                description: input.description.trim(),
                deadline: deadlineDate,
                submissionUrl: input.submissionUrl?.trim() || LMS_SUBMISSION_URL,
                isCompleted: false,
            },
        });

        revalidatePortalRoutes(true);
        return { success: true, data: task };
    } catch (error) {
        console.error("Gagal membuat tugas baru:", error);
        return { success: false, error: "Terjadi kesalahan sistem saat menyimpan tugas." };
    }
}

export async function updateTask(
    id: string,
    input: Partial<TaskInput> & { isCompleted?: boolean }
) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (!id?.trim()) {
        return { success: false, error: "ID tugas tidak valid." };
    }

    try {
        const dataToUpdate: Record<string, unknown> = {};

        if (input.courseName !== undefined) {
            const cleaned = input.courseName.trim();
            if (!cleaned) {
                return { success: false, error: "Nama mata kuliah tidak boleh kosong." };
            }
            dataToUpdate.courseName = cleaned;
        }
        if (input.title !== undefined) {
            const cleaned = input.title.trim();
            if (!cleaned) {
                return { success: false, error: "Judul tugas tidak boleh kosong." };
            }
            dataToUpdate.title = cleaned;
        }
        if (input.description !== undefined) {
            const cleaned = input.description.trim();
            if (!cleaned) {
                return { success: false, error: "Deskripsi tugas tidak boleh kosong." };
            }
            dataToUpdate.description = cleaned;
        }
        if (input.deadline !== undefined) {
            const deadlineDate = new Date(input.deadline);
            if (isNaN(deadlineDate.getTime())) {
                return { success: false, error: "Format tanggal deadline tidak valid." };
            }
            dataToUpdate.deadline = deadlineDate;
        }
        if (input.submissionUrl !== undefined) {
            dataToUpdate.submissionUrl = input.submissionUrl?.trim() || LMS_SUBMISSION_URL;
        }
        if (input.isCompleted !== undefined) {
            dataToUpdate.isCompleted = input.isCompleted;
        }

        const task = await prisma.task.update({
            where: { id },
            data: dataToUpdate,
        });

        revalidatePortalRoutes(true);
        return { success: true, data: task };
    } catch (error) {
        console.error("Gagal memperbarui tugas:", error);
        return { success: false, error: "Terjadi kesalahan sistem saat memperbarui tugas." };
    }
}

export async function toggleTaskStatus(id: string, isCompleted: boolean) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (!id?.trim()) {
        return { success: false, error: "ID tugas tidak valid." };
    }

    try {
        const task = await prisma.task.update({
            where: { id },
            data: { isCompleted },
        });

        revalidatePortalRoutes(true);
        return { success: true, data: task };
    } catch (error) {
        console.error("Gagal mengubah status tugas:", error);
        return { success: false, error: "Gagal memperbarui status tugas di database." };
    }
}

export async function deleteTask(id: string) {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        return { success: false, error: "Akses ditolak. Silakan login sebagai admin." };
    }

    if (!id?.trim()) {
        return { success: false, error: "ID tugas tidak valid." };
    }

    try {
        await prisma.task.delete({
            where: { id },
        });

        revalidatePortalRoutes(true);
        return { success: true };
    } catch (error) {
        console.error("Gagal menghapus tugas:", error);
        return { success: false, error: "Gagal menghapus tugas dari database." };
    }
}

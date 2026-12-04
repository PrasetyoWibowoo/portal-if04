import { getSchedules } from "@/app/actions/schedules";
import { getTasks } from "@/app/actions/tasks";
import { getCurrentStudentSession } from "@/app/actions/student";

/**
 * Mengambil data jadwal, tugas, dan sesi mahasiswa aktif untuk halaman publik.
 */
export async function getPortalPageData() {
    const [scheduleResult, taskResult, studentSession] = await Promise.all([
        getSchedules(),
        getTasks(),
        getCurrentStudentSession(),
    ]);

    const schedules = scheduleResult.success ? scheduleResult.data : [];
    const tasks = taskResult.success ? taskResult.data : [];

    const loadErrors: string[] = [];
    if (!scheduleResult.success) {
        loadErrors.push(scheduleResult.error || "Gagal memuat jadwal kuliah.");
    }
    if (!taskResult.success) {
        loadErrors.push(taskResult.error || "Gagal memuat daftar tugas.");
    }

    return {
        schedules,
        tasks,
        studentSession,
        loadError: loadErrors.length > 0 ? loadErrors.join(" ") : null,
    };
}

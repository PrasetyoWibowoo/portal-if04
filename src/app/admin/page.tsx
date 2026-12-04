import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSchedules } from "@/app/actions/schedules";
import { getTasks } from "@/app/actions/tasks";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export default async function AdminPage() {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
        redirect("/admin/login");
    }

    const [scheduleResult, taskResult] = await Promise.all([
        getSchedules(),
        getTasks(),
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

    return (
        <AdminDashboardClient
            initialSchedules={schedules}
            initialTasks={tasks}
            loadError={loadErrors.length > 0 ? loadErrors.join(" ") : null}
        />
    );
}

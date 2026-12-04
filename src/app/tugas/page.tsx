import type { Metadata } from "next";
import { getPortalPageData } from "@/lib/portal-data";
import { TasksPageClient } from "@/components/TasksPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Tugas & Deadline IF-04 | Portal Kelas IF-04",
    description:
        "Pelacak tugas kuliah, tenggat waktu, tautan pengumpulan, dan progres mahasiswa IF-04 semester ganjil.",
};

export default async function TugasPage() {
    const { schedules, tasks, studentSession, loadError } = await getPortalPageData();

    return (
        <TasksPageClient
            initialSchedules={schedules}
            initialTasks={tasks}
            initialStudent={studentSession}
            loadError={loadError}
        />
    );
}

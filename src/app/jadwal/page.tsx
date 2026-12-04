import type { Metadata } from "next";
import { getPortalPageData } from "@/lib/portal-data";
import { SchedulePageClient } from "@/components/SchedulePageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Jadwal Kuliah IF-04 | Portal Kelas IF-04",
    description:
        "Jadwal perkuliahan harian dan matriks mingguan kelas IF-04 semester ganjil (mahasiswa baru).",
};

export default async function JadwalPage() {
    const { schedules, tasks, studentSession, loadError } = await getPortalPageData();

    return (
        <SchedulePageClient
            initialSchedules={schedules}
            initialTasks={tasks}
            initialStudent={studentSession}
            loadError={loadError}
        />
    );
}

import type { Metadata } from "next";
import { getPortalPageData } from "@/lib/portal-data";
import { SchedulePageClient } from "@/components/SchedulePageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Jadwal Kuliah IF-04 | Portal Kelas IF-04",
    description:
        "Jadwal perkuliahan harian dan matriks mingguan kelas IF-04 semester ganjil (mahasiswa baru).",
};

interface JadwalPageProps {
    searchParams: Promise<{ hari?: string }>;
}

export default async function JadwalPage({ searchParams }: JadwalPageProps) {
    const [{ schedules, tasks, studentSession, loadError }, params] = await Promise.all([
        getPortalPageData(),
        searchParams,
    ]);

    const parsedDay = params.hari !== undefined ? Number(params.hari) : NaN;
    const initialDayOverride =
        Number.isInteger(parsedDay) && parsedDay >= 0 && parsedDay <= 7
            ? parsedDay
            : null;

    return (
        <SchedulePageClient
            initialSchedules={schedules}
            initialTasks={tasks}
            initialStudent={studentSession}
            initialDayOverride={initialDayOverride}
            loadError={loadError}
        />
    );
}

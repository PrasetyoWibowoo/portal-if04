import { getPortalPageData } from "@/lib/portal-data";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { schedules, tasks, studentSession, loadError } = await getPortalPageData();

  return (
    <HomeClient
      initialSchedules={schedules}
      initialTasks={tasks}
      initialStudent={studentSession}
      loadError={loadError}
    />
  );
}

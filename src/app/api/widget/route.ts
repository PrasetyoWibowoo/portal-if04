import { NextRequest, NextResponse } from "next/server";
import { getSchedules } from "@/app/actions/schedules";
import { getTasks } from "@/app/actions/tasks";
import {
    APP_TIMEZONE,
    getDayName,
    getIsoDayOfWeek,
    getMinutesInJakarta,
    getTaskUrgency,
    getTodayClassStatus,
    parseTimeToMinutes,
} from "@/lib/schedule-utils";

export const dynamic = "force-dynamic";

function resolvePortalUrl(request: NextRequest): string {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const forwardedProto =
        request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    if (forwardedHost && !forwardedHost.startsWith("0.0.0.0")) {
        return `${forwardedProto}://${forwardedHost}`;
    }
    const host = request.headers.get("host");
    if (host && !host.startsWith("0.0.0.0") && !host.startsWith("localhost")) {
        return `https://${host}`;
    }
    return "https://if4.web.id";
}

export async function GET(request: NextRequest) {
    const [scheduleResult, taskResult] = await Promise.all([
        getSchedules(),
        getTasks("active"),
    ]);

    if (!scheduleResult.success || !taskResult.success) {
        return NextResponse.json(
            {
                ok: false,
                error: "Database sementara tidak tersedia.",
            },
            {
                status: 503,
                headers: {
                    "Cache-Control": "no-store",
                    "Access-Control-Allow-Origin": "*",
                },
            }
        );
    }

    const now = new Date();
    const nowMs = now.getTime();
    const dayOfWeek = getIsoDayOfWeek(now);
    const dayLabel = getDayName(dayOfWeek);
    const nowMinutes = getMinutesInJakarta(now);
    const timeLabel = `${new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: APP_TIMEZONE,
    }).format(now)} WIB`;

    const schedules = scheduleResult.data;
    const status = getTodayClassStatus(schedules, now);

    const todaySchedules = schedules
        .filter((s) => s.dayOfWeek === dayOfWeek)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((s) => {
            const startMins = parseTimeToMinutes(s.startTime);
            const endMins = parseTimeToMinutes(s.endTime);
            return {
                id: s.id,
                courseName: s.courseName,
                startTime: s.startTime,
                endTime: s.endTime,
                room: s.room,
                lecturer: s.lecturer,
                isOngoing: nowMinutes >= startMins && nowMinutes < endMins,
                isPast: nowMinutes >= endMins,
            };
        });

    const activeTasks = taskResult.data;
    const oneDayMs = 24 * 60 * 60 * 1000;
    let urgentTaskCount = 0;

    const tasks = activeTasks.slice(0, 12).map((t) => {
        const urgency = getTaskUrgency(t.deadline, t.isCompleted, nowMs);
        const diffMs = new Date(t.deadline).getTime() - nowMs;
        const isOverdue = diffMs < 0;
        const isUrgent = diffMs > 0 && diffMs < oneDayMs;
        if (isUrgent) {
            urgentTaskCount += 1;
        }
        const deadlineShort = new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: APP_TIMEZONE,
        }).format(new Date(t.deadline));

        return {
            id: t.id,
            courseName: t.courseName,
            title: t.title,
            deadline: t.deadline.toISOString(),
            deadlineShort: `${deadlineShort} WIB`,
            urgencyLabel: urgency.label,
            urgencyLevel: urgency.level,
            isUrgent,
            isOverdue,
        };
    });

    // Hitung total urgent bila tugas aktif > 12
    if (activeTasks.length > 12) {
        urgentTaskCount = activeTasks.filter((t) => {
            const diffMs = new Date(t.deadline).getTime() - nowMs;
            return diffMs > 0 && diffMs < oneDayMs;
        }).length;
    }

    const scheduleStatus = {
        type: status.type,
        message: status.message ?? null,
        courseName: status.schedule?.courseName ?? null,
        room: status.schedule?.room ?? null,
        lecturer: status.schedule?.lecturer ?? null,
        startTime: status.schedule?.startTime ?? null,
        endTime: status.schedule?.endTime ?? null,
        remainingMins: status.remainingMins ?? null,
        diffMins: status.diffMins ?? null,
    };

    return NextResponse.json(
        {
            ok: true,
            generatedAt: now.toISOString(),
            timeLabel,
            dayOfWeek,
            dayLabel,
            portalUrl: resolvePortalUrl(request),
            scheduleStatus,
            todaySchedules,
            tasks,
            activeTaskCount: activeTasks.length,
            urgentTaskCount,
        },
        {
            status: 200,
            headers: {
                "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
                "Access-Control-Allow-Origin": "*",
            },
        }
    );
}

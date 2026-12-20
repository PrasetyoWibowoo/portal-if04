import { NextRequest, NextResponse } from "next/server";
import { getSchedules } from "@/app/actions/schedules";
import { getTasks } from "@/app/actions/tasks";
import {
    APP_TIMEZONE,
    LMS_SUBMISSION_URL,
    extractLecturerCode,
    getDayName,
    getIsoDayOfWeek,
    getMinutesInJakarta,
    getNextScheduledClass,
    getTaskUrgency,
    getTodayClassStatus,
    parseTimeToMinutes,
} from "@/lib/schedule-utils";

export const dynamic = "force-dynamic";

const CLASS_CODE = "PS1IF-14-REG-04";

function toAsciiPunctuation(text: string): string {
    return text
        .replace(/[\u2022\u00B7]/g, "|")
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u00A0]/g, " ")
        .trim();
}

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

function getDateKeyJakarta(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: APP_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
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
                    "Content-Type": "application/json; charset=utf-8",
                    "Cache-Control": "no-store",
                    "Access-Control-Allow-Origin": "*",
                },
            }
        );
    }

    const portalUrl = resolvePortalUrl(request);
    const now = new Date();
    const nowMs = now.getTime();
    const dateKey = getDateKeyJakarta(now);
    const dayOfWeek = getIsoDayOfWeek(now);
    const dayLabel = getDayName(dayOfWeek);
    const nowMinutes = getMinutesInJakarta(now);
    const timeOnly = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: APP_TIMEZONE,
    }).format(now);
    const timeLabel = `${timeOnly} WIB`;

    const schedules = scheduleResult.data;
    const status = getTodayClassStatus(schedules, now);
    const nextDay = getNextScheduledClass(schedules, now);

    const todaySchedules = schedules
        .filter((s) => s.dayOfWeek === dayOfWeek)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((s) => {
            const startMins = parseTimeToMinutes(s.startTime);
            const endMins = parseTimeToMinutes(s.endTime);
            return {
                id: s.id,
                dayOfWeek: s.dayOfWeek,
                courseName: toAsciiPunctuation(s.courseName),
                startTime: s.startTime,
                endTime: s.endTime,
                room: toAsciiPunctuation(s.room),
                lecturer: s.lecturer ? toAsciiPunctuation(s.lecturer) : null,
                lecturerCode: toAsciiPunctuation(extractLecturerCode(s.lecturer)),
                isOngoing: nowMinutes >= startMins && nowMinutes < endMins,
                isPast: nowMinutes >= endMins,
                minsUntilStart: startMins > nowMinutes ? startMins - nowMinutes : null,
                remainingMins:
                    nowMinutes >= startMins && nowMinutes < endMins ? endMins - nowMinutes : null,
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
        const isNew = nowMs - new Date(t.createdAt).getTime() < oneDayMs;
        if (isUrgent) {
            urgentTaskCount += 1;
        }
        const deadlineShort = new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: APP_TIMEZONE,
        })
            .format(new Date(t.deadline))
            .replace(/\./g, ":");

        return {
            id: t.id,
            courseName: toAsciiPunctuation(t.courseName),
            title: toAsciiPunctuation(t.title),
            deadline: t.deadline.toISOString(),
            createdAt: t.createdAt.toISOString(),
            deadlineShort: `${toAsciiPunctuation(deadlineShort)} WIB`,
            urgencyLabel: toAsciiPunctuation(urgency.label),
            urgencyLevel: urgency.level,
            submissionUrl: t.submissionUrl?.trim() || LMS_SUBMISSION_URL,
            isUrgent,
            isOverdue,
            isNew,
        };
    });

    if (activeTasks.length > 12) {
        urgentTaskCount = activeTasks.filter((t) => {
            const diffMs = new Date(t.deadline).getTime() - nowMs;
            return diffMs > 0 && diffMs < oneDayMs;
        }).length;
    }

    const scheduleStatus = {
        type: status.type,
        message: status.message ? toAsciiPunctuation(status.message) : null,
        courseName: status.schedule ? toAsciiPunctuation(status.schedule.courseName) : null,
        room: status.schedule ? toAsciiPunctuation(status.schedule.room) : null,
        lecturer: status.schedule?.lecturer ? toAsciiPunctuation(status.schedule.lecturer) : null,
        lecturerCode: status.schedule
            ? toAsciiPunctuation(extractLecturerCode(status.schedule.lecturer))
            : null,
        startTime: status.schedule?.startTime ?? null,
        endTime: status.schedule?.endTime ?? null,
        remainingMins: status.remainingMins ?? null,
        diffMins: status.diffMins ?? null,
        dayOfWeek: status.schedule?.dayOfWeek ?? dayOfWeek,
    };

    const nextDaySchedule = nextDay
        ? {
              dayOfWeek: nextDay.dayOfWeek,
              dayLabel: nextDay.dayLabel,
              daysAhead: nextDay.daysAhead,
              courseName: toAsciiPunctuation(nextDay.schedule.courseName),
              room: toAsciiPunctuation(nextDay.schedule.room),
              startTime: nextDay.schedule.startTime,
              endTime: nextDay.schedule.endTime,
              lecturerCode: toAsciiPunctuation(extractLecturerCode(nextDay.schedule.lecturer)),
          }
        : null;

    // Daftar notifikasi terpadu (dipakai Web, iOS Scriptable, dan Android APK)
    const notificationItems: {
        id: string;
        kind: "class_soon" | "task_urgent" | "task_new";
        title: string;
        body: string;
        url: string;
    }[] = [];

    for (const s of todaySchedules) {
        if (s.minsUntilStart !== null && s.minsUntilStart <= 30) {
            notificationItems.push({
                id: `class:${dateKey}:${s.id}`,
                kind: "class_soon",
                title: `${s.minsUntilStart} mnt lagi: ${s.courseName}`,
                body: `Ruang ${s.room} | ${s.startTime} - ${s.endTime} WIB`,
                url: `${portalUrl}/jadwal?hari=${dayOfWeek}`,
            });
        }
    }

    for (const t of tasks) {
        if (t.isUrgent) {
            notificationItems.push({
                id: `urgent:${t.id}`,
                kind: "task_urgent",
                title: `Deadline dekat: ${t.title}`,
                body: `${t.courseName} | ${t.urgencyLabel} (${t.deadlineShort})`,
                url: t.submissionUrl || `${portalUrl}/tugas`,
            });
        } else if (t.isNew) {
            notificationItems.push({
                id: `new:${t.id}`,
                kind: "task_new",
                title: `Tugas baru: ${t.title}`,
                body: `${t.courseName} | Tenggat ${t.deadlineShort}`,
                url: `${portalUrl}/tugas`,
            });
        }
    }

    return NextResponse.json(
        {
            ok: true,
            generatedAt: now.toISOString(),
            dateKey,
            timeLabel,
            dayOfWeek,
            dayLabel,
            classCode: CLASS_CODE,
            portalUrl,
            lmsUrl: LMS_SUBMISSION_URL,
            scheduleStatus,
            nextDaySchedule,
            todaySchedules,
            tasks,
            activeTaskCount: activeTasks.length,
            urgentTaskCount,
            notificationItems,
        },
        {
            status: 200,
            headers: {
                "Content-Type": "application/json; charset=utf-8",
                "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
                "Access-Control-Allow-Origin": "*",
            },
        }
    );
}

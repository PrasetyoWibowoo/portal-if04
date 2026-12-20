import type { Schedule, Task } from "@prisma/client";

export const DAYS_LIST = [
    { day: 1, label: "Senin", short: "Sen" },
    { day: 2, label: "Selasa", short: "Sel" },
    { day: 3, label: "Rabu", short: "Rab" },
    { day: 4, label: "Kamis", short: "Kam" },
    { day: 5, label: "Jumat", short: "Jum" },
    { day: 6, label: "Sabtu", short: "Sab" },
    { day: 7, label: "Minggu", short: "Min" },
] as const;

export const DAY_NAMES = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;
export const APP_TIMEZONE = "Asia/Jakarta";
export const LMS_SUBMISSION_URL = "https://lms.telkomuniversity.ac.id/";

const WEEKDAY_MAP: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
};

/**
 * Mengonversi tanggal ke nomor hari Prisma (1 = Senin .. 7 = Minggu)
 * secara deterministik di zona waktu Asia/Jakarta agar SSR dan browser selalu sinkron.
 */
export function getIsoDayOfWeek(date: Date = new Date()): number {
    try {
        const short = new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            timeZone: APP_TIMEZONE,
        }).format(date);
        if (WEEKDAY_MAP[short]) return WEEKDAY_MAP[short];
    } catch {
        // Fallback standar jika Intl gagal
    }
    const d = date.getDay();
    return d === 0 ? 7 : d;
}

export function getDayName(dayOfWeek: number): string {
    return DAY_NAMES[dayOfWeek] || "Hari";
}

export function getMinutesInJakarta(date: Date = new Date()): number {
    try {
        const parts = new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: APP_TIMEZONE,
        }).formatToParts(date);
        const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
        const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
        return h * 60 + m;
    } catch {
        return date.getHours() * 60 + date.getMinutes();
    }
}

export function parseTimeToMinutes(timeStr: string): number {
    const [hours, mins] = timeStr.split(":").map(Number);
    return (hours || 0) * 60 + (mins || 0);
}

export function getDurationMinutes(startTime: string, endTime: string): number {
    return Math.max(0, parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime));
}

export function formatDurationCompact(startTime: string, endTime: string): string {
    const diff = getDurationMinutes(startTime, endTime);
    if (diff <= 0) return "";
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    if (hours > 0 && mins > 0) return `${hours}j ${mins}m`;
    if (hours > 0) return `${hours} jam`;
    return `${mins} mnt`;
}

export function findCourseTasks(courseName: string, tasks: Task[]): Task[] {
    if (!tasks || tasks.length === 0) return [];
    const schedNorm = courseName.toLowerCase().trim();
    const schedIsLab = schedNorm.startsWith("praktikum ");
    return tasks.filter((t) => {
        const taskNorm = t.courseName.toLowerCase().trim();
        if (taskNorm === schedNorm) return true;
        const taskIsLab = taskNorm.startsWith("praktikum ");
        if (schedIsLab !== taskIsLab) return false;
        return taskNorm.includes(schedNorm) || schedNorm.includes(taskNorm);
    });
}

export interface TaskUrgencyInfo {
    label: string;
    shortLabel: string;
    level: "completed" | "overdue" | "urgent" | "soon" | "relaxed";
    badgeClass: string;
}

export function formatShortDeadlineJakarta(deadlineInput: Date | string): string {
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: APP_TIMEZONE,
    }).format(new Date(deadlineInput));
}

export function formatFullDeadlineJakarta(deadlineInput: Date | string): string {
    return new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: APP_TIMEZONE,
    }).format(new Date(deadlineInput));
}

export function getTaskUrgency(
    deadlineInput: Date | string,
    isCompleted: boolean,
    nowMs: number | null = null
): TaskUrgencyInfo {
    const deadlineDate = new Date(deadlineInput);
    const shortDate = formatShortDeadlineJakarta(deadlineDate);

    if (isCompleted) {
        return {
            label: "Selesai",
            shortLabel: `Selesai (${shortDate})`,
            level: "completed",
            badgeClass:
                "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 font-semibold",
        };
    }

    if (nowMs === null) {
        return {
            label: shortDate,
            shortLabel: shortDate,
            level: "relaxed",
            badgeClass: "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium",
        };
    }

    const diffMs = deadlineDate.getTime() - nowMs;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMs < 0) {
        return {
            label: "Lewat Tenggat",
            shortLabel: `Lewat (${shortDate})`,
            level: "overdue",
            badgeClass: "bg-rose-500/12 text-rose-800 dark:text-rose-300 font-semibold",
        };
    }

    if (diffHours < 24) {
        return {
            label: diffHours <= 0 ? "Kurang dari 1 jam" : `${diffHours} jam lagi`,
            shortLabel: diffHours <= 0 ? "< 1 jam" : `Hari ini (${shortDate})`,
            level: "urgent",
            badgeClass: "bg-rose-500/12 text-rose-800 dark:text-rose-300 font-semibold",
        };
    }

    if (diffDays <= 3) {
        return {
            label: `${diffDays} hari lagi`,
            shortLabel: `${diffDays}h lagi (${shortDate})`,
            level: "soon",
            badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold",
        };
    }

    return {
        label: `${diffDays} hari lagi`,
        shortLabel: shortDate,
        level: "relaxed",
        badgeClass: "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium",
    };
}

export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        try {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(textarea);
            return ok;
        } catch {
            return false;
        }
    }
}

export interface TodayClassStatus {
    type: "ongoing" | "upcoming" | "done" | "free";
    schedule?: Schedule;
    remainingMins?: number;
    diffMins?: number;
    message?: string;
}

export function getTodayClassStatus(
    schedules: Schedule[],
    now: Date = new Date()
): TodayClassStatus {
    const dayOfWeek = getIsoDayOfWeek(now);
    const todaySchedules = schedules
        .filter((s) => s.dayOfWeek === dayOfWeek)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (todaySchedules.length === 0) {
        return { type: "free", message: "Tidak ada kelas hari ini" };
    }

    const nowMinutes = getMinutesInJakarta(now);

    for (const schedule of todaySchedules) {
        const startMins = parseTimeToMinutes(schedule.startTime);
        const endMins = parseTimeToMinutes(schedule.endTime);

        if (nowMinutes >= startMins && nowMinutes < endMins) {
            return {
                type: "ongoing",
                schedule,
                remainingMins: endMins - nowMinutes,
            };
        }
    }

    for (const schedule of todaySchedules) {
        const startMins = parseTimeToMinutes(schedule.startTime);
        if (nowMinutes < startMins) {
            return {
                type: "upcoming",
                schedule,
                diffMins: startMins - nowMinutes,
            };
        }
    }

    return { type: "done", message: "Semua kelas hari ini selesai" };
}

export function extractLecturerCode(lecturer: string | null | undefined): string {
    if (!lecturer) return "";
    const bracketMatches = lecturer.match(/\[([^\]]+)\]/g);
    if (bracketMatches && bracketMatches.length > 0) {
        return bracketMatches[bracketMatches.length - 1].replace(/[\[\]]/g, "").trim();
    }
    return lecturer.trim();
}

export interface NextScheduledClassInfo {
    dayOfWeek: number;
    dayLabel: string;
    daysAhead: number;
    schedule: Schedule;
}

/**
 * Mencari jadwal kuliah berikutnya pada hari-hari setelah hari ini (untuk widget
 * dan ringkasan saat kelas hari ini sudah selesai atau akhir pekan).
 */
export function getNextScheduledClass(
    schedules: Schedule[],
    now: Date = new Date()
): NextScheduledClassInfo | null {
    if (!schedules || schedules.length === 0) return null;
    const today = getIsoDayOfWeek(now);

    for (let offset = 1; offset <= 7; offset++) {
        const targetDay = ((today - 1 + offset) % 7) + 1;
        const candidates = schedules
            .filter((s) => s.dayOfWeek === targetDay)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
        if (candidates.length > 0) {
            return {
                dayOfWeek: targetDay,
                dayLabel: getDayName(targetDay),
                daysAhead: offset,
                schedule: candidates[0],
            };
        }
    }
    return null;
}

export function applyStudentProgressToTasks(
    tasks: Task[],
    progressMap?: Record<string, boolean>
): Task[] {
    if (!progressMap) return tasks;
    return tasks.map((t) => ({
        ...t,
        isCompleted: progressMap[t.id] !== undefined ? progressMap[t.id] : t.isCompleted,
    }));
}

export function countSchedulesByDay(schedules: Schedule[]): Record<number, number> {
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 7; i++) counts[i] = 0;
    schedules.forEach((s) => {
        counts[s.dayOfWeek] = (counts[s.dayOfWeek] || 0) + 1;
    });
    return counts;
}

export function getAvailableCourseNames(
    schedules: Schedule[],
    tasks: Task[]
): string[] {
    const set = new Set<string>();
    schedules.forEach((s) => {
        const name = s.courseName.trim();
        if (name) set.add(name);
    });
    tasks.forEach((t) => {
        const name = t.courseName.trim();
        if (name) set.add(name);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id-ID"));
}

export function filterSchedulesList(
    schedules: Schedule[],
    selectedDay: number,
    searchQuery: string
): Schedule[] {
    let list =
        selectedDay === 0
            ? [...schedules]
            : schedules.filter((s) => s.dayOfWeek === selectedDay);

    if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        list = list.filter(
            (s) =>
                s.courseName.toLowerCase().includes(q) ||
                (s.lecturer && s.lecturer.toLowerCase().includes(q)) ||
                s.room.toLowerCase().includes(q)
        );
    }

    return list.sort((a, b) => {
        if (selectedDay === 0 && a.dayOfWeek !== b.dayOfWeek) {
            return a.dayOfWeek - b.dayOfWeek;
        }
        return a.startTime.localeCompare(b.startTime);
    });
}

export interface TaskFilterOptions {
    filter: "active" | "urgent" | "completed" | "all";
    searchQuery: string;
    courseFilter?: string;
    sortBy?: "deadline" | "course";
    nowMs: number | null;
}

export function filterTasksList(
    tasks: Task[],
    {
        filter,
        searchQuery,
        courseFilter = "all",
        sortBy = "deadline",
        nowMs,
    }: TaskFilterOptions
): Task[] {
    let list = [...tasks];
    const oneDayMs = 24 * 60 * 60 * 1000;

    if (filter === "active") {
        list = list.filter((t) => !t.isCompleted);
    } else if (filter === "urgent") {
        list = list.filter((t) => {
            if (t.isCompleted || nowMs === null) return false;
            const d = new Date(t.deadline).getTime();
            return d - nowMs > 0 && d - nowMs < oneDayMs;
        });
    } else if (filter === "completed") {
        list = list.filter((t) => t.isCompleted);
    }

    if (courseFilter && courseFilter !== "all") {
        const target = courseFilter.toLowerCase().trim();
        list = list.filter((t) => t.courseName.toLowerCase().trim() === target);
    }

    if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        list = list.filter(
            (t) =>
                t.title.toLowerCase().includes(q) ||
                t.courseName.toLowerCase().includes(q) ||
                (t.description && t.description.toLowerCase().includes(q))
        );
    }

    return list.sort((a, b) => {
        if (a.isCompleted !== b.isCompleted) {
            return a.isCompleted ? 1 : -1;
        }
        if (sortBy === "course") {
            const cmp = a.courseName.localeCompare(b.courseName, "id-ID");
            if (cmp !== 0) return cmp;
        }
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
}

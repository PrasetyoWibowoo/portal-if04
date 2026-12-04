"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Schedule, Task } from "@prisma/client";
import {
    Clock,
    MapPin,
    User,
    Calendar,
    LayoutGrid,
    List,
    Share2,
    Copy,
    Check,
    ClipboardList,
    Edit2,
    Trash2,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import {
    copyToClipboard,
    DAYS_LIST,
    findCourseTasks,
    formatDurationCompact,
    getIsoDayOfWeek,
    getMinutesInJakarta,
    parseTimeToMinutes,
} from "@/lib/schedule-utils";

interface WeeklyScheduleMatrixProps {
    schedules: Schedule[];
    tasks?: Task[];
    onEdit?: (schedule: Schedule) => void;
    onDelete?: (id: string) => void;
    isAdmin?: boolean;
}

export function WeeklyScheduleMatrix({
    schedules,
    tasks = [],
    onEdit,
    onDelete,
    isAdmin = false,
}: WeeklyScheduleMatrixProps) {
    const { showToast } = useToast();
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [matrixFormat, setMatrixFormat] = useState<"compact-grid" | "timetable-list">("compact-grid");
    const [filterScope, setFilterScope] = useState<"active-only" | "all-days">("active-only");
    const [nowMs, setNowMs] = useState<number | null>(null);
    const copyTimerRef = useRef<number | null>(null);

    useEffect(() => {
        const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
        const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const currentDay = useMemo(() => getIsoDayOfWeek(), []);
    const currentMins = useMemo(
        () => (nowMs !== null ? getMinutesInJakarta(new Date(nowMs)) : null),
        [nowMs]
    );

    const schedulesByDay = useMemo(() => {
        const map = new Map<number, Schedule[]>();
        for (let i = 1; i <= 7; i++) {
            map.set(i, []);
        }

        schedules.forEach((s) => {
            const list = map.get(s.dayOfWeek) || [];
            list.push(s);
            map.set(s.dayOfWeek, list);
        });

        for (let i = 1; i <= 7; i++) {
            map.get(i)?.sort((a, b) => a.startTime.localeCompare(b.startTime));
        }

        return map;
    }, [schedules]);

    const activeDayIds = useMemo(() => {
        const activeIds = new Set<number>();
        schedules.forEach((s) => activeIds.add(s.dayOfWeek));
        if (currentDay >= 1 && currentDay <= 5) {
            activeIds.add(currentDay);
        }
        return activeIds;
    }, [schedules, currentDay]);

    const displayedDays = useMemo(() => {
        if (filterScope === "all-days") {
            return DAYS_LIST;
        }
        const filtered = DAYS_LIST.filter((d) => activeDayIds.has(d.day));
        return filtered.length > 0 ? filtered : DAYS_LIST.slice(0, 5);
    }, [filterScope, activeDayIds]);

    const handleCopySchedule = async (s: Schedule, dayName: string) => {
        const lecturerLine = s.lecturer ? `\nDosen: ${s.lecturer}` : "";
        const text = `Jadwal Kuliah IF-04\nHari: ${dayName}\nMata Kuliah: ${s.courseName}\nWaktu: ${s.startTime} - ${s.endTime} WIB\nRuang: ${s.room}${lecturerLine}`;
        const ok = await copyToClipboard(text);
        if (ok) {
            setCopiedId(s.id);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
            showToast("Rincian jadwal berhasil disalin.", "success");
        } else {
            showToast("Gagal menyalin ke clipboard.", "error");
        }
    };

    const handleShareWA = (s: Schedule, dayName: string) => {
        const lecturerLine = s.lecturer ? `\nDosen: ${s.lecturer}` : "";
        const text = `*Pengingat Kuliah IF-04*\nHari: ${dayName}\nMata Kuliah: *${s.courseName}*\nJam: ${s.startTime} - ${s.endTime} WIB\nRuang: ${s.room}${lecturerLine}`;
        window.open(
            `https://wa.me/?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    const getCourseActiveTasks = (courseName: string) => {
        return findCourseTasks(courseName, tasks).filter((t) => !t.isCompleted);
    };

    return (
        <div className="w-full space-y-4">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
                                Matriks Jadwal Mingguan
                            </h2>
                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                {schedules.length} sesi kuliah terdaftar dalam sepekan
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950">
                            <button
                                type="button"
                                onClick={() => setFilterScope("active-only")}
                                className={`min-h-[44px] px-3 rounded-md text-xs transition-colors ${filterScope === "active-only"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200 dark:border-zinc-700"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                Hari Aktif ({activeDayIds.size})
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterScope("all-days")}
                                className={`min-h-[44px] px-3 rounded-md text-xs transition-colors ${filterScope === "all-days"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200 dark:border-zinc-700"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                7 Hari
                            </button>
                        </div>

                        <div className="flex items-center p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950">
                            <button
                                type="button"
                                onClick={() => setMatrixFormat("compact-grid")}
                                className={`min-h-[44px] px-3 rounded-md text-xs transition-colors inline-flex items-center gap-1.5 ${matrixFormat === "compact-grid"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200 dark:border-zinc-700"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                                title="Tampilan Kolom Hari"
                            >
                                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Grid</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setMatrixFormat("timetable-list")}
                                className={`min-h-[44px] px-3 rounded-md text-xs transition-colors inline-flex items-center gap-1.5 ${matrixFormat === "timetable-list"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200 dark:border-zinc-700"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                                title="Tampilan Tabel Agenda"
                            >
                                <List className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Tabel</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {schedules.length === 0 ? (
                <div
                    role="status"
                    className="p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-1.5"
                >
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Tidak ada jadwal kuliah yang cocok.
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        Ubah kata kunci pencarian atau periksa kembali daftar jadwal mingguan.
                    </p>
                </div>
            ) : (
                <>
                    {matrixFormat === "compact-grid" && (
                <div
                    className={`grid gap-3 ${displayedDays.length <= 3
                        ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
                        : displayedDays.length === 4
                            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                            : displayedDays.length === 5
                                ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
                                : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
                        }`}
                >
                    {displayedDays.map((day) => {
                        const isToday = day.day === currentDay;
                        const daySchedules = schedulesByDay.get(day.day) || [];

                        return (
                            <section
                                key={day.day}
                                aria-label={`Jadwal hari ${day.label}`}
                                className={`flex flex-col rounded-xl border overflow-hidden ${isToday
                                    ? "border-emerald-500/40 bg-emerald-500/[0.03] dark:bg-emerald-950/15"
                                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                                    }`}
                            >
                                <div
                                    className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${isToday
                                        ? "border-emerald-500/30 bg-emerald-500/10"
                                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60"
                                        }`}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <h3
                                            className={`text-xs font-bold ${isToday
                                                ? "text-emerald-800 dark:text-emerald-300"
                                                : "text-zinc-900 dark:text-zinc-100"
                                                }`}
                                        >
                                            {day.label}
                                        </h3>
                                        {isToday && (
                                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                                · Hari Ini
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-mono text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 tabular-nums">
                                        {daySchedules.length} MK
                                    </span>
                                </div>

                                <div className="divide-y divide-zinc-100 dark:divide-zinc-800 flex-1">
                                    {daySchedules.length === 0 ? (
                                        <div className="py-8 px-3 text-center text-zinc-600 dark:text-zinc-400 text-xs">
                                            Tidak ada jadwal
                                        </div>
                                    ) : (
                                        daySchedules.map((schedule) => {
                                            const startMins = parseTimeToMinutes(schedule.startTime);
                                            const endMins = parseTimeToMinutes(schedule.endTime);
                                            const isNowActive =
                                                isToday &&
                                                currentMins !== null &&
                                                currentMins >= startMins &&
                                                currentMins < endMins;
                                            const isPastToday =
                                                isToday &&
                                                currentMins !== null &&
                                                currentMins >= endMins;
                                            const duration = formatDurationCompact(schedule.startTime, schedule.endTime);
                                            const activeCourseTasks = getCourseActiveTasks(schedule.courseName);

                                            return (
                                                <div
                                                    key={schedule.id}
                                                    className={`p-3 text-left space-y-1.5 ${isNowActive
                                                        ? "bg-emerald-500/10"
                                                        : isPastToday
                                                            ? "opacity-70"
                                                            : ""
                                                        }`}
                                                >
                                                    <div className="flex items-center justify-between gap-1.5">
                                                        <span className="font-mono text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 tabular-nums">
                                                            <Clock className="w-3 h-3 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                                                            {schedule.startTime} - {schedule.endTime}
                                                        </span>
                                                        {isNowActive && (
                                                            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                                                Berlangsung
                                                            </span>
                                                        )}
                                                        {isPastToday && (
                                                            <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                                                Selesai
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h4 className="text-xs font-bold text-zinc-950 dark:text-zinc-50 leading-snug">
                                                        {schedule.courseName}
                                                    </h4>

                                                    {activeCourseTasks.length > 0 && (
                                                        <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-rose-500/12 text-rose-800 dark:text-rose-300">
                                                            <ClipboardList className="w-3 h-3" aria-hidden="true" />
                                                            <span>{activeCourseTasks.length} tugas aktif</span>
                                                        </div>
                                                    )}

                                                    <div className="space-y-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                                                        <div className="flex items-center justify-between gap-1.5">
                                                            <span className="inline-flex items-center gap-1 min-w-0">
                                                                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                                <span className="font-mono truncate">{schedule.room}</span>
                                                            </span>
                                                            {duration && (
                                                                <span className="font-mono tabular-nums shrink-0">
                                                                    {duration}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {schedule.lecturer && (
                                                            <div className="flex items-center gap-1">
                                                                <User className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                                <span className="truncate">{schedule.lecturer}</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="pt-1 flex items-center justify-between gap-1">
                                                        <div className="flex items-center">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopySchedule(schedule, day.label)}
                                                                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                                                title="Salin rincian"
                                                                aria-label={`Salin ${schedule.courseName}`}
                                                            >
                                                                {copiedId === schedule.id ? (
                                                                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                                                ) : (
                                                                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleShareWA(schedule, day.label)}
                                                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-500/12 transition-colors"
                                                                title="Bagikan ke WhatsApp"
                                                                aria-label={`Bagikan ${schedule.courseName} ke WhatsApp`}
                                                            >
                                                                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                            </button>
                                                        </div>

                                                        {isAdmin && (
                                                            <div className="flex items-center">
                                                                {onEdit && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onEdit(schedule)}
                                                                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                                                        aria-label={`Edit ${schedule.courseName}`}
                                                                        title="Edit"
                                                                    >
                                                                        <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                                    </button>
                                                                )}
                                                                {onDelete && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onDelete(schedule.id)}
                                                                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                                                        aria-label={`Hapus ${schedule.courseName}`}
                                                                        title="Hapus"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}

            {matrixFormat === "timetable-list" && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-700 dark:text-zinc-300 font-semibold">
                                    <th scope="col" className="py-3 px-4">Hari & Jam</th>
                                    <th scope="col" className="py-3 px-4">Mata Kuliah</th>
                                    <th scope="col" className="py-3 px-4">Tugas</th>
                                    <th scope="col" className="py-3 px-4">Ruangan</th>
                                    <th scope="col" className="py-3 px-4">Dosen</th>
                                    <th scope="col" className="py-3 px-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {displayedDays.flatMap((day) => {
                                    const daySchedules = schedulesByDay.get(day.day) || [];
                                    const isToday = day.day === currentDay;

                                    if (daySchedules.length === 0) return [];

                                    return daySchedules.map((schedule) => {
                                        const startMins = parseTimeToMinutes(schedule.startTime);
                                        const endMins = parseTimeToMinutes(schedule.endTime);
                                        const isNowActive =
                                            isToday &&
                                            currentMins !== null &&
                                            currentMins >= startMins &&
                                            currentMins < endMins;
                                        const activeCourseTasks = getCourseActiveTasks(schedule.courseName);

                                        return (
                                            <tr
                                                key={schedule.id}
                                                className={`transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${isNowActive ? "bg-emerald-500/[0.06]" : ""
                                                    }`}
                                            >
                                                <td className="py-2.5 px-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`font-semibold px-2 py-0.5 rounded text-[11px] ${isToday
                                                                ? "bg-emerald-700 text-white"
                                                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                                                                }`}
                                                        >
                                                            {day.label}
                                                        </span>
                                                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                                            {schedule.startTime} - {schedule.endTime}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-4 font-semibold text-zinc-950 dark:text-zinc-50">
                                                    {schedule.courseName}
                                                </td>

                                                <td className="py-2.5 px-4 whitespace-nowrap">
                                                    {activeCourseTasks.length > 0 ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/12 text-rose-800 dark:text-rose-300">
                                                            <ClipboardList className="w-3 h-3" aria-hidden="true" />
                                                            {activeCourseTasks.length} aktif
                                                        </span>
                                                    ) : (
                                                        <span className="text-zinc-600 dark:text-zinc-400">-</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-4 whitespace-nowrap">
                                                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                                                        {schedule.room}
                                                    </span>
                                                </td>

                                                <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400">
                                                    {schedule.lecturer || "-"}
                                                </td>

                                                <td className="py-2 px-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopySchedule(schedule, day.label)}
                                                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                                            title="Salin rincian"
                                                            aria-label={`Salin ${schedule.courseName}`}
                                                        >
                                                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleShareWA(schedule, day.label)}
                                                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-500/12"
                                                            title="Bagikan ke WhatsApp"
                                                            aria-label={`Bagikan ${schedule.courseName} ke WhatsApp`}
                                                        >
                                                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                        </button>
                                                        {isAdmin && onEdit && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onEdit(schedule)}
                                                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                                                aria-label={`Edit ${schedule.courseName}`}
                                                                title="Edit"
                                                            >
                                                                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                            </button>
                                                        )}
                                                        {isAdmin && onDelete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onDelete(schedule.id)}
                                                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                                                aria-label={`Hapus ${schedule.courseName}`}
                                                                title="Hapus"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    });
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
                </>
            )}
        </div>
    );
}

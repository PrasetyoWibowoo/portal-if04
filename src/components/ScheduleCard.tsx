"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { Schedule, Task } from "@prisma/client";
import {
    Clock,
    MapPin,
    Copy,
    Check,
    Edit2,
    Trash2,
    Share2,
    GraduationCap,
    Calendar,
    CheckCircle2,
    Circle,
    ExternalLink,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import {
    copyToClipboard,
    findCourseTasks,
    getDayName,
    getDurationMinutes,
    getMinutesInJakarta,
    getTaskUrgency,
    LMS_SUBMISSION_URL,
    parseTimeToMinutes,
} from "@/lib/schedule-utils";

interface ScheduleCardProps {
    schedule: Schedule;
    tasks?: Task[];
    isToday?: boolean;
    isAdmin?: boolean;
    onEdit?: (schedule: Schedule) => void;
    onDelete?: (id: string) => void;
    onToggleTask?: (id: string, currentStatus: boolean) => void;
}

export const ScheduleCard = React.memo(function ScheduleCard({
    schedule,
    tasks = [],
    isToday = false,
    isAdmin = false,
    onEdit,
    onDelete,
    onToggleTask,
}: ScheduleCardProps) {
    const { showToast } = useToast();
    const [nowMs, setNowMs] = useState<number | null>(null);

    useEffect(() => {
        const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
        const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
        };
    }, []);

    const statusData = useMemo(() => {
        const startTotalMin = parseTimeToMinutes(schedule.startTime);
        const endTotalMin = parseTimeToMinutes(schedule.endTime);
        const durationMin = getDurationMinutes(schedule.startTime, schedule.endTime);

        if (!isToday || nowMs === null) {
            return { status: "normal" as const, progress: 0, durationMin };
        }

        const currentTotalMin = getMinutesInJakarta(new Date(nowMs));

        if (currentTotalMin >= startTotalMin && currentTotalMin < endTotalMin) {
            const elapsed = currentTotalMin - startTotalMin;
            const progress = durationMin > 0
                ? Math.min(100, Math.max(0, Math.round((elapsed / durationMin) * 100)))
                : 0;
            return {
                status: "ongoing" as const,
                progress,
                durationMin,
                remainingMins: endTotalMin - currentTotalMin,
            };
        }

        if (currentTotalMin >= endTotalMin) {
            return { status: "past" as const, progress: 100, durationMin };
        }

        if (startTotalMin - currentTotalMin <= 45 && startTotalMin - currentTotalMin > 0) {
            return {
                status: "upcoming_soon" as const,
                progress: 0,
                durationMin,
                startsInMins: startTotalMin - currentTotalMin,
            };
        }

        return { status: "upcoming" as const, progress: 0, durationMin };
    }, [isToday, schedule.startTime, schedule.endTime, nowMs]);

    const courseTasks = useMemo(
        () => findCourseTasks(schedule.courseName, tasks),
        [tasks, schedule.courseName]
    );

    const activeTasksCount = useMemo(
        () => courseTasks.filter((t) => !t.isCompleted).length,
        [courseTasks]
    );

    const dayName = getDayName(schedule.dayOfWeek);

    const handleCopyDetails = async () => {
        const text = `${schedule.courseName}\nHari: ${dayName}\nWaktu: ${schedule.startTime} - ${schedule.endTime} WIB\nRuang: ${schedule.room}${schedule.lecturer ? `\nDosen: ${schedule.lecturer}` : ""}`;
        const ok = await copyToClipboard(text);
        if (ok) {
            showToast("Info mata kuliah berhasil disalin.", "success");
        } else {
            showToast("Gagal menyalin ke clipboard.", "error");
        }
    };

    const handleShareWA = () => {
        const text = `*Jadwal Kuliah IF-04*\n*${schedule.courseName}*\nHari: ${dayName}\nWaktu: ${schedule.startTime} - ${schedule.endTime} WIB (${statusData.durationMin} mnt)\nRuang: ${schedule.room}${schedule.lecturer ? `\nDosen: ${schedule.lecturer}` : ""}`;
        window.open(
            `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    return (
        <article
            className={`rounded-xl border p-3.5 sm:p-4 transition-colors hover-lift ${statusData.status === "ongoing"
                ? "border-emerald-500/40 bg-emerald-500/[0.04] dark:bg-emerald-950/20"
                : statusData.status === "upcoming_soon"
                    ? "border-amber-500/40 bg-amber-500/[0.04] dark:bg-amber-950/20"
                    : statusData.status === "past"
                        ? "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 opacity-80"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                }`}
        >
            <div className="space-y-2.5">
                {/* Baris Waktu & Status */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            <span>{schedule.startTime} - {schedule.endTime} WIB</span>
                        </span>

                        <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                            ({statusData.durationMin} mnt)
                        </span>

                        {statusData.status === "ongoing" && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/12 text-emerald-800 dark:text-emerald-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
                                Berlangsung ({statusData.remainingMins} mnt lagi)
                            </span>
                        )}

                        {statusData.status === "upcoming_soon" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300">
                                Mulai dlm {statusData.startsInMins} mnt
                            </span>
                        )}

                        {statusData.status === "past" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                <Check className="w-3 h-3" aria-hidden="true" />
                                Selesai
                            </span>
                        )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-xs font-mono font-medium text-zinc-800 dark:text-zinc-200 max-w-full min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                        <span className="truncate sm:whitespace-normal">{schedule.room}</span>
                    </span>
                </div>

                {statusData.status === "ongoing" && (
                    <div className="w-full bg-emerald-200/70 dark:bg-emerald-950 h-1 rounded-full overflow-hidden">
                        <div
                            className="bg-emerald-600 dark:bg-emerald-400 h-full rounded-full transition-all duration-300"
                            style={{ width: `${statusData.progress}%` }}
                        />
                    </div>
                )}

                {/* Nama Mata Kuliah & Dosen Inline (Tanpa Nested Card) */}
                <div>
                    <h3 className="text-base font-bold tracking-tight text-balance text-zinc-950 dark:text-zinc-50">
                        {schedule.courseName}
                    </h3>
                    {schedule.lecturer && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                            <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{schedule.lecturer}</span>
                        </p>
                    )}
                </div>

                {/* Daftar Tugas Terkait Mata Kuliah (Flat Hairline List) */}
                {courseTasks.length > 0 && (
                    <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                                Tugas Terkait ({courseTasks.length})
                            </span>
                            {activeTasksCount > 0 ? (
                                <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                                    {activeTasksCount} aktif
                                </span>
                            ) : (
                                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                    Semua selesai
                                </span>
                            )}
                        </div>

                        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                            {courseTasks.map((t) => {
                                const dlInfo = getTaskUrgency(t.deadline, t.isCompleted, nowMs);
                                return (
                                    <li key={t.id} className="flex items-start gap-1.5 py-1">
                                        <button
                                            type="button"
                                            onClick={() => onToggleTask?.(t.id, t.isCompleted)}
                                            className="min-w-[44px] min-h-[44px] -ml-2.5 -mt-1.5 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 check-bounce"
                                            aria-label={
                                                t.isCompleted
                                                    ? `Tandai "${t.title}" belum selesai`
                                                    : `Tandai "${t.title}" selesai`
                                            }
                                        >
                                            {t.isCompleted ? (
                                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                            ) : (
                                                <Circle className="w-4 h-4" aria-hidden="true" />
                                            )}
                                        </button>

                                        <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                            <span
                                                className={`text-xs font-medium truncate ${t.isCompleted
                                                    ? "line-through text-zinc-600 dark:text-zinc-400"
                                                    : "text-zinc-900 dark:text-zinc-100"
                                                    }`}
                                            >
                                                {t.title}
                                            </span>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className={`px-1.5 py-0.5 rounded text-xs font-mono ${dlInfo.badgeClass}`}>
                                                    {dlInfo.shortLabel}
                                                </span>
                                                <a
                                                    href={LMS_SUBMISSION_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="min-h-[44px] px-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
                                                    aria-label={`Kumpulkan ${t.title} di LMS`}
                                                >
                                                    <span>Kumpul</span>
                                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                                </a>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}

                {/* Baris Aksi Bawah */}
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="font-medium">{dayName}</span>
                        {isToday && (
                            <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/12 text-emerald-800 dark:text-emerald-300">
                                Hari Ini
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handleShareWA}
                            className="min-h-[44px] px-3 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/12 transition-colors inline-flex items-center gap-1.5"
                            aria-label={`Bagikan ${schedule.courseName} ke WhatsApp`}
                        >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Bagikan</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleCopyDetails}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            title="Salin info jadwal"
                            aria-label={`Salin info ${schedule.courseName}`}
                        >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        {isAdmin && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => onEdit?.(schedule)}
                                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                    aria-label={`Edit ${schedule.courseName}`}
                                    title="Edit jadwal"
                                >
                                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete?.(schedule.id)}
                                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                    aria-label={`Hapus ${schedule.courseName}`}
                                    title="Hapus jadwal"
                                >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
});

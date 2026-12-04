"use client";

import { useEffect, useState, useMemo } from "react";
import type { Schedule } from "@prisma/client";
import { Clock, BookOpen, CheckCircle2, Pencil } from "lucide-react";
import { APP_TIMEZONE, getMinutesInJakarta, getTodayClassStatus } from "@/lib/schedule-utils";

interface RealtimeClockProps {
    schedules?: Schedule[];
    variant?: "inline" | "compact";
    studentName?: string;
    onEditName?: () => void;
}

export function RealtimeClock({
    schedules = [],
    variant = "inline",
    studentName = "",
    onEditName,
}: RealtimeClockProps) {
    const [currentTime, setCurrentTime] = useState<Date | null>(null);

    useEffect(() => {
        const initId = window.setTimeout(() => {
            setCurrentTime(new Date());
        }, 0);
        const intervalId = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
        };
    }, []);

    const timeFormatted = useMemo(() => {
        if (!currentTime) return "--:--:--";
        return new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
            timeZone: APP_TIMEZONE,
        }).format(currentTime);
    }, [currentTime]);

    const dateFormatted = useMemo(() => {
        if (!currentTime) return "Memuat tanggal...";
        return new Intl.DateTimeFormat("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: APP_TIMEZONE,
        }).format(currentTime);
    }, [currentTime]);

    const greeting = useMemo(() => {
        if (!currentTime) return "Halo";
        const totalMinutes = getMinutesInJakarta(currentTime);
        if (totalMinutes >= 240 && totalMinutes < 660) return "Selamat Pagi";
        if (totalMinutes >= 660 && totalMinutes < 900) return "Selamat Siang";
        if (totalMinutes >= 900 && totalMinutes < 1110) return "Selamat Sore";
        return "Selamat Malam";
    }, [currentTime]);

    const status = useMemo(() => {
        if (!currentTime) return null;
        return getTodayClassStatus(schedules, currentTime);
    }, [currentTime, schedules]);

    if (variant === "compact") {
        return (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 font-mono text-xs tabular-nums">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="font-semibold">{timeFormatted}</span>
                <span className="text-zinc-600 dark:text-zinc-400">WIB</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {greeting}, {studentName || "Mahasiswa IF-04"}
                </p>
                {onEditName && (
                    <button
                        type="button"
                        onClick={onEditName}
                        className="min-h-[44px] -my-2.5 px-2 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 inline-flex items-center gap-1 transition-colors"
                        aria-label={studentName ? `Ganti akun (${studentName})` : "Masuk atau buat profil dengan Nama dan PIN"}
                    >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>{studentName ? "Ganti akun" : "Masuk / Simpan progres"}</span>
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <span>{dateFormatted}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    {timeFormatted} WIB
                </span>
            </div>

            {status && (
                <div className="text-xs">
                    {status.type === "ongoing" && status.schedule && (
                        <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" aria-hidden="true" />
                            <span className="font-semibold">Berlangsung:</span>
                            <span>{status.schedule.courseName}</span>
                            <span className="text-zinc-700 dark:text-zinc-300 font-mono">
                                ({status.schedule.room}, sisa {status.remainingMins} mnt)
                            </span>
                        </div>
                    )}

                    {status.type === "upcoming" && status.schedule && (
                        <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/12 text-amber-800 dark:text-amber-300 font-medium">
                            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="font-semibold">Berikutnya:</span>
                            <span>{status.schedule.courseName}</span>
                            <span className="font-mono">
                                ({status.schedule.startTime} WIB, {status.diffMins} mnt lagi)
                            </span>
                        </div>
                    )}

                    {(status.type === "done" || status.type === "free") && (
                        <div className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                            <span>{status.message}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

"use client";

import { useId, useMemo } from "react";
import { m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { getIsoDayOfWeek } from "@/lib/schedule-utils";

interface DayFilterProps {
    selectedDay: number; // 0 = Semua Hari, 1 = Senin, ..., 7 = Minggu
    onSelectDay: (day: number) => void;
    scheduleCounts?: Record<number, number>;
}

const DAYS = [
    { day: 0, label: "Semua", short: "Semua" },
    { day: 1, label: "Senin", short: "Sen" },
    { day: 2, label: "Selasa", short: "Sel" },
    { day: 3, label: "Rabu", short: "Rab" },
    { day: 4, label: "Kamis", short: "Kam" },
    { day: 5, label: "Jumat", short: "Jum" },
    { day: 6, label: "Sabtu", short: "Sab" },
    { day: 7, label: "Minggu", short: "Min" },
];

export function DayFilter({
    selectedDay,
    onSelectDay,
    scheduleCounts = {},
}: DayFilterProps) {
    const pillId = useId();
    const prefersReducedMotion = useSafeReducedMotion();
    const todayDayOfWeek = useMemo(() => getIsoDayOfWeek(), []);

    const totalAllCount = useMemo(() => {
        return Object.values(scheduleCounts).reduce((a, b) => a + b, 0);
    }, [scheduleCounts]);

    return (
        <div className="w-full">
            <div
                className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900"
                role="tablist"
                aria-label="Filter Hari Kuliah"
            >
                {DAYS.map((d) => {
                    const isSelected = selectedDay === d.day;
                    const isToday = todayDayOfWeek === d.day;
                    const count = d.day === 0 ? totalAllCount : scheduleCounts[d.day] || 0;

                    return (
                        <button
                            key={d.day}
                            type="button"
                            onClick={() => onSelectDay(d.day)}
                            className={`relative min-w-0 sm:flex-1 min-h-[44px] px-1.5 sm:px-2 py-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${isSelected
                                ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 font-medium"
                                }`}
                            aria-label={`Pilih hari ${d.label}`}
                            aria-selected={isSelected}
                            role="tab"
                        >
                            {isSelected && (
                                <m.span
                                    layoutId={prefersReducedMotion ? undefined : `day-filter-pill-${pillId}`}
                                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                    className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700"
                                    aria-hidden="true"
                                />
                            )}
                            <span className="relative z-10">{d.short}</span>
                            {isToday && (
                                <span
                                    className="relative z-10 w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0"
                                    title="Hari ini"
                                    aria-hidden="true"
                                />
                            )}
                            {count > 0 && (
                                <span
                                    className={`relative z-10 text-[11px] font-mono tabular-nums px-1 rounded ${isSelected
                                        ? "bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200"
                                        : "text-zinc-600 dark:text-zinc-400"
                                        }`}
                                >
                                    {count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

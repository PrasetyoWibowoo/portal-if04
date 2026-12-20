"use client";

import React, { useMemo, useState, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Schedule, Task } from "@prisma/client";
import { AnimatePresence, m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { Navbar } from "@/components/Navbar";
import { DayFilter } from "@/components/DayFilter";
import { ScheduleCard } from "@/components/ScheduleCard";
import { RealtimeClock } from "@/components/RealtimeClock";
import { StudentNameModal } from "@/components/StudentNameModal";
import { WeeklyScheduleMatrix } from "@/components/WeeklyScheduleMatrix";
import { RouteErrorState } from "@/components/RouteErrorState";
import { PortalFooter } from "@/components/PortalFooter";
import {
    AnimatedSection,
    AnimatedCard,
    PageTransition,
} from "@/components/AnimatedSection";
import { useStudentPortal } from "@/hooks/useStudentPortal";
import type { StudentProfileDTO } from "@/app/actions/student";
import {
    DAYS_LIST,
    countSchedulesByDay,
    filterSchedulesList,
    getAvailableCourseNames,
    getDayName,
    getIsoDayOfWeek,
} from "@/lib/schedule-utils";
import {
    Search,
    X,
    Calendar,
    LayoutGrid,
    ArrowRight,
    ClipboardList,
} from "lucide-react";

interface SchedulePageClientProps {
    initialSchedules: Schedule[];
    initialTasks: Task[];
    initialStudent: StudentProfileDTO | null;
    initialDayOverride?: number | null;
    loadError?: string | null;
}

export function SchedulePageClient({
    initialSchedules,
    initialTasks,
    initialStudent,
    initialDayOverride = null,
    loadError = null,
}: SchedulePageClientProps) {
    const router = useRouter();
    const viewTabId = useId();
    const prefersReducedMotion = useSafeReducedMotion();
    const {
        student,
        effectiveTasks,
        showNameModal,
        nameModalNotice,
        openNameModal,
        handleCloseNameModal,
        handleToggleTask,
        handleStudentAuthSuccess,
        handleStudentLoggedOut,
    } = useStudentPortal(initialTasks, initialStudent);

    const todayDayOfWeek = useMemo(() => getIsoDayOfWeek(), []);
    const hasTodaySchedules = useMemo(
        () => initialSchedules.some((s) => s.dayOfWeek === todayDayOfWeek),
        [initialSchedules, todayDayOfWeek]
    );

    const [selectedDay, setSelectedDay] = useState<number>(() => {
        if (initialDayOverride !== null && initialDayOverride >= 0 && initialDayOverride <= 7) {
            return initialDayOverride;
        }
        return hasTodaySchedules ? todayDayOfWeek : 0;
    });
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"daily" | "matrix">("daily");

    const scheduleCounts = useMemo(
        () => countSchedulesByDay(initialSchedules),
        [initialSchedules]
    );

    const uniqueCourseCount = useMemo(
        () => getAvailableCourseNames(initialSchedules, []).length,
        [initialSchedules]
    );

    const activeTasksCount = useMemo(
        () => effectiveTasks.filter((t) => !t.isCompleted).length,
        [effectiveTasks]
    );

    const filteredSchedules = useMemo(
        () => filterSchedulesList(initialSchedules, selectedDay, searchQuery),
        [initialSchedules, selectedDay, searchQuery]
    );

    const searchFilteredAllDays = useMemo(
        () => filterSchedulesList(initialSchedules, 0, searchQuery),
        [initialSchedules, searchQuery]
    );

    const groupedByDay = useMemo(() => {
        if (selectedDay !== 0) return [];
        const groups: { day: number; label: string; items: Schedule[] }[] = [];
        for (const d of DAYS_LIST) {
            const items = filteredSchedules.filter((s) => s.dayOfWeek === d.day);
            if (items.length > 0) {
                groups.push({ day: d.day, label: d.label, items });
            }
        }
        return groups;
    }, [selectedDay, filteredSchedules]);

    return (
        <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
            <Navbar tasks={effectiveTasks} schedules={initialSchedules} />

            <PageTransition>
            <main
                id="main-content"
                className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4"
            >
                {loadError && (
                    <RouteErrorState
                        message={loadError}
                        onRetry={() => router.refresh()}
                    />
                )}

                <AnimatedSection
                    aria-label="Ringkasan jadwal kuliah"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance text-zinc-950 dark:text-zinc-50">
                                    Jadwal Kuliah IF-04
                                </h1>
                                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    Semester Ganjil (Mahasiswa Baru)
                                </span>
                            </div>

                            <RealtimeClock
                                schedules={initialSchedules}
                                variant="inline"
                                studentName={student?.displayName || ""}
                                onEditName={() => openNameModal(null)}
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
                            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
                                <span>{scheduleCounts[todayDayOfWeek] || 0} hari ini</span>
                                <span aria-hidden="true">·</span>
                                <span>{initialSchedules.length} sesi</span>
                                <span aria-hidden="true">·</span>
                                <span>{uniqueCourseCount} MK</span>
                            </div>

                            <Link
                                href="/tugas"
                                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                            >
                                <ClipboardList className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                <span>
                                    {activeTasksCount > 0 ? `${activeTasksCount} Tugas Aktif` : "Buka Tugas"}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </AnimatedSection>

                <AnimatedSection aria-label="Pencarian dan mode tampilan jadwal" className="space-y-3" delay={0.08}>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="relative flex-1">
                            <label htmlFor="schedule-search-input" className="sr-only">
                                Cari mata kuliah, dosen, atau ruangan
                            </label>
                            <Search
                                className="w-4 h-4 text-zinc-600 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                aria-hidden="true"
                            />
                            <input
                                id="schedule-search-input"
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari mata kuliah, dosen, atau ruang kelas..."
                                className="w-full h-11 pl-10 pr-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-0 top-0 w-11 h-11 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-lg"
                                    aria-label="Bersihkan pencarian jadwal"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div
                            className="flex items-center p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 shrink-0"
                            role="tablist"
                            aria-label="Pilih tampilan jadwal"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={viewMode === "daily"}
                                onClick={() => setViewMode("daily")}
                                className={`relative flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${viewMode === "daily"
                                    ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                {viewMode === "daily" && (
                                    <m.span
                                        layoutId={prefersReducedMotion ? undefined : `sched-view-pill-${viewTabId}`}
                                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                        className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <Calendar className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                                <span className="relative z-10">Agenda Harian</span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                aria-selected={viewMode === "matrix"}
                                onClick={() => setViewMode("matrix")}
                                className={`relative flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${viewMode === "matrix"
                                    ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                {viewMode === "matrix" && (
                                    <m.span
                                        layoutId={prefersReducedMotion ? undefined : `sched-view-pill-${viewTabId}`}
                                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                        className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <LayoutGrid className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                                <span className="relative z-10">Matriks Mingguan</span>
                            </button>
                        </div>
                    </div>

                    {viewMode === "daily" && (
                        <DayFilter
                            selectedDay={selectedDay}
                            onSelectDay={setSelectedDay}
                            scheduleCounts={scheduleCounts}
                        />
                    )}
                </AnimatedSection>

                <AnimatePresence mode="wait">
                {viewMode === "daily" ? (
                    <m.section
                        key="daily"
                        aria-label="Daftar jadwal kuliah"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
                                {selectedDay === 0
                                    ? `Menampilkan ${filteredSchedules.length} dari ${initialSchedules.length} sesi sepekan`
                                    : `Hari ${getDayName(selectedDay)} · ${filteredSchedules.length} sesi`}
                            </span>

                            <div className="flex items-center gap-2">
                                {hasTodaySchedules && selectedDay !== todayDayOfWeek && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDay(todayDayOfWeek)}
                                        className="min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 inline-flex items-center gap-1 transition-colors"
                                    >
                                        <span>Ke Hari Ini ({getDayName(todayDayOfWeek)})</span>
                                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                )}
                                {selectedDay !== 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDay(0)}
                                        className="min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1 transition-colors"
                                    >
                                        <span>Semua Hari</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {filteredSchedules.length === 0 ? (
                            <div
                                role="status"
                                className="p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-3"
                            >
                                <div className="space-y-1">
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {searchQuery
                                            ? `Tidak ada mata kuliah yang cocok dengan "${searchQuery}".`
                                            : selectedDay === 0
                                                ? "Belum ada jadwal kuliah yang terdaftar."
                                                : `Tidak ada jadwal kuliah di hari ${getDayName(selectedDay)}.`}
                                    </p>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Gunakan tombol di bawah untuk melihat jadwal lengkap sepekan.
                                    </p>
                                </div>

                                {(searchQuery || selectedDay !== 0) && (
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        {searchQuery && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchQuery("")}
                                                className="min-h-[44px] px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                                            >
                                                Bersihkan Pencarian
                                            </button>
                                        )}
                                        {selectedDay !== 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedDay(0)}
                                                className="min-h-[44px] px-4 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 text-xs font-semibold transition-colors"
                                            >
                                                Tampilkan Semua Hari ({initialSchedules.length})
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : selectedDay === 0 ? (
                            <div className="space-y-5">
                                {groupedByDay.map((group) => {
                                    const isGroupToday = group.day === todayDayOfWeek;
                                    return (
                                        <section
                                            key={group.day}
                                            aria-labelledby={`day-group-${group.day}`}
                                            className="space-y-2.5"
                                        >
                                            <div className="pb-1.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <h2
                                                        id={`day-group-${group.day}`}
                                                        className={`text-base font-bold tracking-tight ${isGroupToday
                                                            ? "text-emerald-800 dark:text-emerald-300"
                                                            : "text-zinc-950 dark:text-zinc-50"
                                                            }`}
                                                    >
                                                        {group.label}
                                                    </h2>
                                                    {isGroupToday && (
                                                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/12 text-emerald-800 dark:text-emerald-300">
                                                            Hari Ini
                                                        </span>
                                                    )}
                                                </div>

                                                <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                                    {group.items.length} MK
                                                </span>
                                            </div>

                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {group.items.map((schedule, i) => (
                                                    <AnimatedCard key={schedule.id} index={i}>
                                                        <ScheduleCard
                                                            schedule={schedule}
                                                            isToday={isGroupToday}
                                                            tasks={effectiveTasks}
                                                            onToggleTask={handleToggleTask}
                                                        />
                                                    </AnimatedCard>
                                                ))}
                                            </div>
                                        </section>
                                    );
                                })}
                            </div>
                        ) : (
                            <section aria-labelledby="single-day-heading" className="space-y-2.5">
                                <div className="pb-1.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <h2
                                            id="single-day-heading"
                                            className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
                                        >
                                            {getDayName(selectedDay)}
                                        </h2>
                                        {selectedDay === todayDayOfWeek && (
                                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/12 text-emerald-800 dark:text-emerald-300">
                                                Hari Ini
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                        {filteredSchedules.length} MK
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {filteredSchedules.map((schedule, i) => (
                                        <AnimatedCard key={schedule.id} index={i}>
                                            <ScheduleCard
                                                schedule={schedule}
                                                isToday={schedule.dayOfWeek === todayDayOfWeek}
                                                tasks={effectiveTasks}
                                                onToggleTask={handleToggleTask}
                                            />
                                        </AnimatedCard>
                                    ))}
                                </div>
                            </section>
                        )}
                    </m.section>
                ) : (
                    <m.section
                        key="matrix"
                        aria-label="Matriks Jadwal Mingguan"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <WeeklyScheduleMatrix
                            schedules={searchFilteredAllDays}
                            tasks={effectiveTasks}
                        />
                    </m.section>
                )}
                </AnimatePresence>

                <StudentNameModal
                    isOpen={showNameModal}
                    currentStudent={student}
                    notice={nameModalNotice}
                    onSuccess={handleStudentAuthSuccess}
                    onLoggedOut={handleStudentLoggedOut}
                    onClose={handleCloseNameModal}
                />
            </main>

            <PortalFooter />
            </PageTransition>
        </div>
    );
}

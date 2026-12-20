"use client";

import React, { useState, useMemo, useEffect, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Schedule, Task } from "@prisma/client";
import { AnimatePresence, m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { Navbar } from "@/components/Navbar";
import { DayFilter } from "@/components/DayFilter";
import { ScheduleCard } from "@/components/ScheduleCard";
import { TaskItem } from "@/components/TaskItem";
import { RealtimeClock } from "@/components/RealtimeClock";
import { WhatsAppExportModal } from "@/components/WhatsAppExportModal";
import { StudentNameModal } from "@/components/StudentNameModal";
import { WeeklyScheduleMatrix } from "@/components/WeeklyScheduleMatrix";
import { RouteErrorState } from "@/components/RouteErrorState";
import { PortalFooter } from "@/components/PortalFooter";
import {
    AnimatedSection,
    AnimatedCard,
    AnimatedProgressBar,
    PageTransition,
} from "@/components/AnimatedSection";
import { useStudentPortal } from "@/hooks/useStudentPortal";
import {
    countSchedulesByDay,
    filterSchedulesList,
    filterTasksList,
    getDayName,
    getIsoDayOfWeek,
} from "@/lib/schedule-utils";
import type { StudentProfileDTO } from "@/app/actions/student";
import {
    Search,
    X,
    Share2,
    BookOpen,
    ClipboardList,
    LayoutGrid,
    Columns2,
    ArrowRight,
    ArrowDown,
} from "lucide-react";

interface HomeClientProps {
    initialSchedules: Schedule[];
    initialTasks: Task[];
    initialStudent: StudentProfileDTO | null;
    loadError?: string | null;
}

export function HomeClient({
    initialSchedules,
    initialTasks,
    initialStudent,
    loadError = null,
}: HomeClientProps) {
    const router = useRouter();
    const layoutTabId = useId();
    const taskTabId = useId();
    const prefersReducedMotion = useSafeReducedMotion();
    const {
        student,
        effectiveTasks,
        nowMs,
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
    const [selectedDay, setSelectedDay] = useState<number>(() =>
        hasTodaySchedules ? todayDayOfWeek : 0
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [taskFilter, setTaskFilter] = useState<"active" | "urgent" | "completed" | "all">("active");
    const [workspaceLayout, setWorkspaceLayout] = useState<"overview" | "matrix">("overview");
    const [isWaModalOpen, setIsWaModalOpen] = useState(false);

    // Sinkronkan navigasi hash URL ke mode tampilan utama agar anchor selalu eksis
    useEffect(() => {
        const handleHashChange = () => {
            if (window.location.hash === "#jadwal-section" || window.location.hash === "#tugas-section") {
                setWorkspaceLayout("overview");
            }
        };
        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, []);

    const scheduleCounts = useMemo(
        () => countSchedulesByDay(initialSchedules),
        [initialSchedules]
    );

    const filteredSchedules = useMemo(
        () => filterSchedulesList(initialSchedules, selectedDay, searchQuery),
        [initialSchedules, selectedDay, searchQuery]
    );

    const filteredTasks = useMemo(
        () =>
            filterTasksList(effectiveTasks, {
                filter: taskFilter,
                searchQuery,
                nowMs,
            }),
        [effectiveTasks, taskFilter, searchQuery, nowMs]
    );

    const activeTasksCount = useMemo(
        () => effectiveTasks.filter((t) => !t.isCompleted).length,
        [effectiveTasks]
    );

    const completedTasksCount = useMemo(
        () => effectiveTasks.filter((t) => t.isCompleted).length,
        [effectiveTasks]
    );

    const totalTasksCount = effectiveTasks.length;
    const taskProgressPercent =
        totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 100;

    const urgentTasksCount = useMemo(() => {
        if (nowMs === null) return 0;
        const oneDayMs = 24 * 60 * 60 * 1000;
        return effectiveTasks.filter((t) => {
            if (t.isCompleted) return false;
            const d = new Date(t.deadline).getTime();
            return d - nowMs > 0 && d - nowMs < oneDayMs;
        }).length;
    }, [effectiveTasks, nowMs]);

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
                    aria-label="Ringkasan hari ini"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance text-zinc-950 dark:text-zinc-50">
                                    Beranda IF-04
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
                                <span>{scheduleCounts[todayDayOfWeek] || 0} kelas hari ini</span>
                                <span aria-hidden="true">·</span>
                                <span>{activeTasksCount} tugas aktif</span>
                                {urgentTasksCount > 0 && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                                            {urgentTasksCount} mendesak
                                        </span>
                                    </>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsWaModalOpen(true)}
                                className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                            >
                                <Share2 className="w-4 h-4" aria-hidden="true" />
                                <span>Ekspor Rekap WA</span>
                            </button>
                        </div>
                    </div>
                </AnimatedSection>

                <AnimatedSection aria-label="Pencarian dan mode tampilan" className="space-y-2.5" delay={0.08}>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="relative flex-1">
                            <Search
                                className="w-4 h-4 text-zinc-600 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari mata kuliah, dosen, ruang, atau tugas..."
                                aria-label="Cari mata kuliah, dosen, ruang, atau tugas"
                                className="w-full h-11 pl-10 pr-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-0 top-0 w-11 h-11 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-lg"
                                    aria-label="Bersihkan pencarian"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div
                            className="flex items-center p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 shrink-0"
                            role="tablist"
                            aria-label="Pilih mode tampilan"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={workspaceLayout === "overview"}
                                onClick={() => setWorkspaceLayout("overview")}
                                className={`relative flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${workspaceLayout === "overview"
                                    ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                {workspaceLayout === "overview" && (
                                    <m.span
                                        layoutId={prefersReducedMotion ? undefined : `ws-pill-${layoutTabId}`}
                                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                        className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <Columns2 className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                                <span className="relative z-10">Ringkasan</span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                aria-selected={workspaceLayout === "matrix"}
                                onClick={() => setWorkspaceLayout("matrix")}
                                className={`relative flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${workspaceLayout === "matrix"
                                    ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                    }`}
                            >
                                {workspaceLayout === "matrix" && (
                                    <m.span
                                        layoutId={prefersReducedMotion ? undefined : `ws-pill-${layoutTabId}`}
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

                    {workspaceLayout === "overview" && (
                        <div className="grid grid-cols-2 gap-2 lg:hidden">
                            <a
                                href="#jadwal-section"
                                className="min-h-[44px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-between"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                                    Jadwal ({filteredSchedules.length})
                                </span>
                                <ArrowDown className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            </a>
                            <a
                                href="#tugas-section"
                                className="min-h-[44px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-between"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <ClipboardList className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                                    Tugas ({activeTasksCount})
                                </span>
                                <ArrowDown className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            </a>
                        </div>
                    )}
                </AnimatedSection>

                <AnimatePresence mode="wait">
                {workspaceLayout === "overview" ? (
                    <m.div
                        key="overview"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                    >
                        <AnimatedSection
                            id="jadwal-section"
                            aria-labelledby="heading-jadwal"
                            className="lg:col-span-7 scroll-mt-24 space-y-3"
                            delay={0.1}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <BookOpen className="w-4 h-4 text-zinc-700 dark:text-zinc-300" aria-hidden="true" />
                                    <h2 id="heading-jadwal" className="text-lg font-bold text-balance text-zinc-950 dark:text-zinc-50">
                                        Jadwal Kuliah
                                    </h2>
                                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                        ({filteredSchedules.length})
                                    </span>
                                </div>

                                <div className="flex items-center gap-1">
                                    {hasTodaySchedules && selectedDay !== todayDayOfWeek && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedDay(todayDayOfWeek)}
                                            className="min-h-[44px] px-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>Ke Hari Ini</span>
                                        </button>
                                    )}
                                    {!hasTodaySchedules && selectedDay !== 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedDay(0)}
                                            className="min-h-[44px] px-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>Semua ({initialSchedules.length})</span>
                                        </button>
                                    )}
                                    <Link
                                        href="/jadwal"
                                        className="min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1 transition-colors"
                                    >
                                        <span>Halaman Jadwal</span>
                                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>

                            <DayFilter
                                selectedDay={selectedDay}
                                onSelectDay={setSelectedDay}
                                scheduleCounts={scheduleCounts}
                            />

                            <div className="space-y-3">
                                {filteredSchedules.length > 0 ? (
                                    filteredSchedules.map((schedule, i) => (
                                        <AnimatedCard key={schedule.id} index={i}>
                                            <ScheduleCard
                                                schedule={schedule}
                                                isToday={schedule.dayOfWeek === todayDayOfWeek}
                                                tasks={effectiveTasks}
                                                onToggleTask={handleToggleTask}
                                            />
                                        </AnimatedCard>
                                    ))
                                ) : (
                                    <div
                                        role="status"
                                        className="p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-1.5"
                                    >
                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                            {searchQuery
                                                ? `Tidak ada mata kuliah yang cocok dengan "${searchQuery}".`
                                                : selectedDay === 0
                                                    ? "Belum ada jadwal kuliah yang terdaftar."
                                                    : `Tidak ada jadwal kuliah di hari ${getDayName(selectedDay)}.`}
                                        </p>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Pilih hari lain atau gunakan filter Semua untuk melihat seluruh jadwal.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </AnimatedSection>

                        <AnimatedSection
                            id="tugas-section"
                            aria-labelledby="heading-tugas"
                            className="lg:col-span-5 scroll-mt-24 space-y-3"
                            delay={0.15}
                        >
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <ClipboardList className="w-4 h-4 text-zinc-700 dark:text-zinc-300" aria-hidden="true" />
                                        <h2 id="heading-tugas" className="text-lg font-bold text-balance text-zinc-950 dark:text-zinc-50">
                                            Tugas & Deadline
                                        </h2>
                                    </div>

                                    <Link
                                        href="/tugas"
                                        className="min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1 transition-colors"
                                    >
                                        <span>Halaman Tugas</span>
                                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </Link>
                                </div>

                                <div className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                                    <span className="font-mono tabular-nums">
                                        {completedTasksCount}/{totalTasksCount} selesai ({taskProgressPercent}%)
                                    </span>
                                    <span>{activeTasksCount} aktif</span>
                                </div>

                                <AnimatedProgressBar percentage={taskProgressPercent} />
                            </div>

                            <div
                                className="flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 overflow-x-auto no-scrollbar"
                                role="tablist"
                                aria-label="Filter Status Tugas"
                            >
                                {[
                                    { key: "active" as const, label: "Aktif", count: activeTasksCount },
                                    { key: "urgent" as const, label: "Mendesak", count: urgentTasksCount },
                                    { key: "completed" as const, label: "Selesai", count: completedTasksCount },
                                    { key: "all" as const, label: "Semua", count: totalTasksCount },
                                ].map((tab) => {
                                    const isSelected = taskFilter === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={isSelected}
                                            onClick={() => setTaskFilter(tab.key)}
                                            className={`relative flex-1 min-w-[70px] min-h-[44px] px-2 py-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 ${isSelected
                                                ? tab.key === "urgent"
                                                    ? "text-rose-700 dark:text-rose-300 font-semibold"
                                                    : "text-zinc-950 dark:text-zinc-50 font-semibold"
                                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                                }`}
                                        >
                                            {isSelected && (
                                                <m.span
                                                    layoutId={prefersReducedMotion ? undefined : `home-task-pill-${taskTabId}`}
                                                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                                    className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span className="relative z-10">{tab.label}</span>
                                            <span className="relative z-10 font-mono text-[11px] tabular-nums">
                                                {tab.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="space-y-3">
                                {filteredTasks.length > 0 ? (
                                    filteredTasks.map((task, i) => (
                                        <AnimatedCard key={task.id} index={i}>
                                            <TaskItem
                                                task={task}
                                                onToggle={handleToggleTask}
                                            />
                                        </AnimatedCard>
                                    ))
                                ) : (
                                    <div
                                        role="status"
                                        className="p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-1.5"
                                    >
                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                            {searchQuery
                                                ? `Tidak ada tugas yang cocok dengan "${searchQuery}".`
                                                : taskFilter === "completed"
                                                    ? "Belum ada tugas yang ditandai selesai."
                                                    : taskFilter === "urgent"
                                                        ? "Tidak ada tugas dengan deadline < 24 jam."
                                                        : "Tidak ada tugas aktif saat ini."}
                                        </p>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            {student
                                                ? `Progres tersimpan di server untuk profil ${student.displayName}.`
                                                : "Masuk dengan Nama dan PIN untuk menyimpan riwayat progres Anda."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </AnimatedSection>
                    </m.div>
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
                            schedules={initialSchedules}
                            tasks={effectiveTasks}
                        />
                    </m.section>
                )}
                </AnimatePresence>

                <WhatsAppExportModal
                    isOpen={isWaModalOpen}
                    onClose={() => setIsWaModalOpen(false)}
                    tasks={effectiveTasks}
                />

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

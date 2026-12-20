"use client";

import React, { useMemo, useState, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Schedule, Task } from "@prisma/client";
import { m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { Navbar } from "@/components/Navbar";
import { TaskItem } from "@/components/TaskItem";
import { WhatsAppExportModal } from "@/components/WhatsAppExportModal";
import { StudentNameModal } from "@/components/StudentNameModal";
import { RouteErrorState } from "@/components/RouteErrorState";
import { PortalFooter } from "@/components/PortalFooter";
import {
    AnimatedSection,
    AnimatedCard,
    AnimatedProgressBar,
    PageTransition,
} from "@/components/AnimatedSection";
import { useStudentPortal } from "@/hooks/useStudentPortal";
import type { StudentProfileDTO } from "@/app/actions/student";
import {
    filterTasksList,
    getAvailableCourseNames,
    LMS_SUBMISSION_URL,
} from "@/lib/schedule-utils";
import {
    Search,
    X,
    Share2,
    Pencil,
    Calendar,
    ArrowRight,
    CheckCircle2,
    User,
    ExternalLink,
} from "lucide-react";

interface TasksPageClientProps {
    initialSchedules: Schedule[];
    initialTasks: Task[];
    initialStudent: StudentProfileDTO | null;
    loadError?: string | null;
}

export function TasksPageClient({
    initialSchedules,
    initialTasks,
    initialStudent,
    loadError = null,
}: TasksPageClientProps) {
    const router = useRouter();
    const filterTabId = useId();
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

    const [searchQuery, setSearchQuery] = useState("");
    const [courseFilter, setCourseFilter] = useState("all");
    const [sortBy, setSortBy] = useState<"deadline" | "course">("deadline");
    const [taskFilter, setTaskFilter] = useState<"active" | "urgent" | "completed" | "all">("active");
    const [isWaModalOpen, setIsWaModalOpen] = useState(false);

    const courseOptions = useMemo(
        () => getAvailableCourseNames(initialSchedules, initialTasks),
        [initialSchedules, initialTasks]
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

    const filteredTasks = useMemo(
        () =>
            filterTasksList(effectiveTasks, {
                filter: taskFilter,
                searchQuery,
                courseFilter,
                sortBy,
                nowMs,
            }),
        [effectiveTasks, taskFilter, searchQuery, courseFilter, sortBy, nowMs]
    );

    const { priorityTasks, standardTasks } = useMemo(() => {
        if (
            nowMs === null ||
            sortBy !== "deadline" ||
            (taskFilter !== "active" && taskFilter !== "all")
        ) {
            return { priorityTasks: [] as Task[], standardTasks: filteredTasks };
        }

        const oneDayMs = 24 * 60 * 60 * 1000;
        const priority: Task[] = [];
        const standard: Task[] = [];

        for (const task of filteredTasks) {
            const diff = new Date(task.deadline).getTime() - nowMs;
            if (!task.isCompleted && diff < oneDayMs) {
                priority.push(task);
            } else {
                standard.push(task);
            }
        }

        return { priorityTasks: priority, standardTasks: standard };
    }, [filteredTasks, nowMs, sortBy, taskFilter]);

    const hasActiveFilters =
        Boolean(searchQuery.trim()) || courseFilter !== "all" || taskFilter !== "all";

    const resetFilters = () => {
        setSearchQuery("");
        setCourseFilter("all");
        setSortBy("deadline");
        setTaskFilter("all");
    };

    const sectionTitle =
        taskFilter === "urgent"
            ? "Tugas Mendesak (< 24 Jam)"
            : taskFilter === "completed"
                ? "Tugas Selesai"
                : taskFilter === "active"
                    ? "Daftar Tugas Aktif"
                    : "Semua Tugas IF-04";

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
                    aria-label="Ringkasan progres tugas"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 space-y-3"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance text-zinc-950 dark:text-zinc-50">
                                    Tugas & Deadline IF-04
                                </h1>
                                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    Semester Ganjil (Mahasiswa Baru)
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 font-medium">
                                    {student ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                                    ) : (
                                        <User className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                                    )}
                                    <span>
                                        {student
                                            ? `Progres tersimpan ke server untuk ${student.displayName}`
                                            : "Masuk dengan Nama & PIN agar progres centang tersimpan permanen"}
                                    </span>
                                </span>

                                <button
                                    type="button"
                                    onClick={() => openNameModal(null)}
                                    className="min-h-[44px] -my-2.5 px-2 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 inline-flex items-center gap-1 transition-colors"
                                >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>{student ? "Ganti akun" : "Masuk / Buat Profil"}</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 shrink-0">
                            <a
                                href={LMS_SUBMISSION_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/12 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-1.5"
                            >
                                <span>Buka LMS Telkom</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>

                            <Link
                                href="/jadwal"
                                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5"
                            >
                                <Calendar className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                                <span>Lihat Jadwal</span>
                                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            </Link>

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

                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                                {completedTasksCount}/{totalTasksCount} tugas selesai ({taskProgressPercent}%)
                            </span>
                            <div className="flex items-center gap-2 font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                <span>{activeTasksCount} aktif</span>
                                {urgentTasksCount > 0 && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                                            {urgentTasksCount} mendesak
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>

                                <AnimatedProgressBar percentage={taskProgressPercent} />
                    </div>
                </AnimatedSection>

                <AnimatedSection aria-label="Filter dan pengurutan tugas" className="space-y-2.5" delay={0.08}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="relative md:col-span-6">
                            <label htmlFor="task-search-input" className="sr-only">
                                Cari judul tugas, mata kuliah, atau catatan
                            </label>
                            <Search
                                className="w-4 h-4 text-zinc-600 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                aria-hidden="true"
                            />
                            <input
                                id="task-search-input"
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari judul tugas, mata kuliah, atau catatan..."
                                className="w-full h-11 pl-10 pr-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-0 top-0 w-11 h-11 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-lg"
                                    aria-label="Bersihkan pencarian tugas"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div className="md:col-span-3">
                            <label htmlFor="task-course-filter" className="sr-only">
                                Filter berdasarkan mata kuliah
                            </label>
                            <select
                                id="task-course-filter"
                                value={courseFilter}
                                onChange={(e) => setCourseFilter(e.target.value)}
                                className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                            >
                                <option value="all">Semua Mata Kuliah</option>
                                {courseOptions.map((course) => (
                                    <option key={course} value={course}>
                                        {course}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-3">
                            <label htmlFor="task-sort-select" className="sr-only">
                                Urutkan daftar tugas
                            </label>
                            <select
                                id="task-sort-select"
                                value={sortBy}
                                onChange={(e) =>
                                    setSortBy(e.target.value === "course" ? "course" : "deadline")
                                }
                                className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                            >
                                <option value="deadline">Urutkan: Tenggat Terdekat</option>
                                <option value="course">Urutkan: Mata Kuliah (A-Z)</option>
                            </select>
                        </div>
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
                                            layoutId={prefersReducedMotion ? undefined : `tasks-filter-pill-${filterTabId}`}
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
                </AnimatedSection>

                <section aria-label="Daftar tugas IF-04" className="space-y-5">
                    {filteredTasks.length === 0 ? (
                        <div
                            role="status"
                            className="p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-3"
                        >
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                    {searchQuery
                                        ? `Tidak ada tugas yang cocok dengan "${searchQuery}".`
                                        : courseFilter !== "all"
                                            ? `Tidak ada tugas pada filter "${courseFilter}".`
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

                            {hasActiveFilters && totalTasksCount > 0 && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="min-h-[44px] px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                                >
                                    Tampilkan Semua Tugas ({totalTasksCount})
                                </button>
                            )}
                        </div>
                    ) : priorityTasks.length > 0 ? (
                        <>
                            <section aria-labelledby="heading-urgent-tasks" className="space-y-2.5">
                                <div className="pb-1.5 border-b border-rose-200/80 dark:border-rose-900/60 flex items-center justify-between gap-2">
                                    <h2
                                        id="heading-urgent-tasks"
                                        className="text-base font-bold text-rose-700 dark:text-rose-300"
                                    >
                                        Perlu Segera Dikumpulkan
                                    </h2>
                                    <span className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                                        {priorityTasks.length} tugas
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {priorityTasks.map((task, i) => (
                                        <AnimatedCard key={task.id} index={i}>
                                            <TaskItem
                                                task={task}
                                                onToggle={handleToggleTask}
                                            />
                                        </AnimatedCard>
                                    ))}
                                </div>
                            </section>

                            {standardTasks.length > 0 && (
                                <section aria-labelledby="heading-other-tasks" className="space-y-2.5">
                                    <div className="pb-1.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                                        <h2
                                            id="heading-other-tasks"
                                            className="text-base font-bold text-zinc-950 dark:text-zinc-50"
                                        >
                                            Tugas Berikutnya
                                        </h2>
                                        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                            {standardTasks.length} tugas
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {standardTasks.map((task, i) => (
                                            <AnimatedCard key={task.id} index={i}>
                                                <TaskItem
                                                    task={task}
                                                    onToggle={handleToggleTask}
                                                />
                                            </AnimatedCard>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    ) : (
                        <section aria-labelledby="heading-all-tasks" className="space-y-2.5">
                            <div className="pb-1.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                                <h2
                                    id="heading-all-tasks"
                                    className="text-base font-bold text-zinc-950 dark:text-zinc-50"
                                >
                                    {sectionTitle}
                                </h2>
                                <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                    {filteredTasks.length} tugas
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {filteredTasks.map((task, i) => (
                                    <AnimatedCard key={task.id} index={i}>
                                        <TaskItem
                                            task={task}
                                            onToggle={handleToggleTask}
                                        />
                                    </AnimatedCard>
                                ))}
                            </div>
                        </section>
                    )}
                </section>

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

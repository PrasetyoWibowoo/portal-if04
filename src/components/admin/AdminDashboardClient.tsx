"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Schedule, Task } from "@prisma/client";
import { Navbar } from "@/components/Navbar";
import { DayFilter } from "@/components/DayFilter";
import { ScheduleCard } from "@/components/ScheduleCard";
import { TaskItem } from "@/components/TaskItem";
import { WeeklyScheduleMatrix } from "@/components/WeeklyScheduleMatrix";
import { ScheduleFormModal } from "@/components/admin/ScheduleFormModal";
import { TaskFormModal } from "@/components/admin/TaskFormModal";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { RouteErrorState } from "@/components/RouteErrorState";
import { deleteSchedule } from "@/app/actions/schedules";
import { deleteTask, toggleTaskStatus } from "@/app/actions/tasks";
import { logoutAdmin } from "@/app/actions/auth";
import { useToast } from "@/components/Toast";
import { getDayName, getIsoDayOfWeek } from "@/lib/schedule-utils";
import {
    BookOpen,
    ClipboardList,
    Search,
    X,
    Plus,
    LayoutGrid,
} from "lucide-react";

interface AdminDashboardClientProps {
    initialSchedules: Schedule[];
    initialTasks: Task[];
    loadError?: string | null;
}

export function AdminDashboardClient({
    initialSchedules,
    initialTasks,
    loadError = null,
}: AdminDashboardClientProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const todayDayOfWeek = useMemo(() => getIsoDayOfWeek(), []);

    const [activeTab, setActiveTab] = useState<"schedules" | "tasks" | "matrix">("schedules");
    const [selectedDay, setSelectedDay] = useState<number>(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [taskFilter, setTaskFilter] = useState<"all" | "active" | "completed">("all");

    const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);

    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const [pendingDelete, setPendingDelete] = useState<{
        type: "schedule" | "task";
        id: string;
        label: string;
    } | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const totalSchedules = initialSchedules.length;
    const totalTasks = initialTasks.length;
    const activeTasks = useMemo(
        () => initialTasks.filter((t) => !t.isCompleted).length,
        [initialTasks]
    );
    const completedTasks = useMemo(
        () => initialTasks.filter((t) => t.isCompleted).length,
        [initialTasks]
    );
    const completionRate =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

    const scheduleCounts = useMemo(() => {
        const counts: Record<number, number> = {};
        for (let i = 1; i <= 7; i++) counts[i] = 0;
        initialSchedules.forEach((s) => {
            counts[s.dayOfWeek] = (counts[s.dayOfWeek] || 0) + 1;
        });
        return counts;
    }, [initialSchedules]);

    const availableCourses = useMemo(() => {
        const set = new Set<string>();
        initialSchedules.forEach((s) => {
            const name = s.courseName.trim();
            if (name) set.add(name);
        });
        initialTasks.forEach((t) => {
            const name = t.courseName.trim();
            if (name) set.add(name);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, "id-ID"));
    }, [initialSchedules, initialTasks]);

    const handleLogout = async () => {
        showToast("Mengakhiri sesi admin...", "default");
        await logoutAdmin();
        router.push("/admin/login");
        router.refresh();
    };

    const handleOpenAddSchedule = () => {
        setEditingSchedule(null);
        setScheduleModalOpen(true);
    };

    const handleOpenEditSchedule = (s: Schedule) => {
        setEditingSchedule(s);
        setScheduleModalOpen(true);
    };

    const handleDeleteSchedule = (id: string) => {
        const target = initialSchedules.find((s) => s.id === id);
        setPendingDelete({
            type: "schedule",
            id,
            label: target?.courseName || "jadwal kuliah ini",
        });
    };

    const handleOpenAddTask = () => {
        setEditingTask(null);
        setTaskModalOpen(true);
    };

    const handleOpenEditTask = (t: Task) => {
        setEditingTask(t);
        setTaskModalOpen(true);
    };

    const handleDeleteTask = (id: string) => {
        const target = initialTasks.find((t) => t.id === id);
        setPendingDelete({
            type: "task",
            id,
            label: target?.title || "tugas ini",
        });
    };

    const handleConfirmDelete = async () => {
        if (!pendingDelete || isDeleting) return;
        setIsDeleting(true);
        try {
            if (pendingDelete.type === "schedule") {
                const res = await deleteSchedule(pendingDelete.id);
                if (res.success) {
                    showToast("Jadwal kuliah berhasil dihapus.", "default");
                    setPendingDelete(null);
                    router.refresh();
                } else {
                    showToast(res.error || "Gagal menghapus jadwal.", "error");
                }
            } else {
                const res = await deleteTask(pendingDelete.id);
                if (res.success) {
                    showToast("Tugas berhasil dihapus.", "default");
                    setPendingDelete(null);
                    router.refresh();
                } else {
                    showToast(res.error || "Gagal menghapus tugas.", "error");
                }
            }
        } catch {
            showToast("Terjadi gangguan sistem saat menghapus data.", "error");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleToggleTask = async (id: string, currentStatus: boolean) => {
        const res = await toggleTaskStatus(id, !currentStatus);
        if (res.success) {
            showToast(
                !currentStatus ? "Tugas ditandai selesai." : "Tugas dikembalikan ke aktif.",
                "success"
            );
            router.refresh();
        } else {
            showToast(res.error || "Gagal memperbarui status tugas.", "error");
        }
    };

    const displayedSchedules = useMemo(() => {
        let list =
            selectedDay === 0
                ? [...initialSchedules]
                : initialSchedules.filter((s) => s.dayOfWeek === selectedDay);

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(
                (s) =>
                    s.courseName.toLowerCase().includes(q) ||
                    (s.lecturer && s.lecturer.toLowerCase().includes(q)) ||
                    (s.room && s.room.toLowerCase().includes(q))
            );
        }

        return list.sort((a, b) => {
            if (a.dayOfWeek !== b.dayOfWeek) {
                return a.dayOfWeek - b.dayOfWeek;
            }
            return a.startTime.localeCompare(b.startTime);
        });
    }, [initialSchedules, selectedDay, searchQuery]);

    const displayedTasks = useMemo(() => {
        let list = [...initialTasks];

        if (taskFilter === "active") {
            list = list.filter((t) => !t.isCompleted);
        } else if (taskFilter === "completed") {
            list = list.filter((t) => t.isCompleted);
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
            return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        });
    }, [initialTasks, taskFilter, searchQuery]);

    return (
        <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
            <Navbar isAdmin={true} onLogout={handleLogout} />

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

                {/* Header Panel Admin Ringkas */}
                <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight text-balance text-zinc-950 dark:text-zinc-50">
                            Kelola Jadwal & Tugas IF-04
                        </h1>
                        <p className="text-xs font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                            {totalSchedules} jadwal kuliah · {activeTasks} tugas aktif · {completedTasks}/{totalTasks} selesai ({completionRate}%)
                        </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {activeTab === "tasks" ? (
                            <button
                                type="button"
                                onClick={handleOpenAddTask}
                                className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 rounded-lg transition-colors inline-flex items-center gap-1.5"
                            >
                                <Plus className="w-4 h-4" aria-hidden="true" />
                                <span>Tambah Tugas</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleOpenAddSchedule}
                                className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 rounded-lg transition-colors inline-flex items-center gap-1.5"
                            >
                                <Plus className="w-4 h-4" aria-hidden="true" />
                                <span>Tambah Jadwal</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* Tab Pengelola & Filter */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                    <div
                        className="flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 overflow-x-auto no-scrollbar"
                        role="tablist"
                        aria-label="Bagian Pengelolaan Admin"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "schedules"}
                            onClick={() => {
                                setActiveTab("schedules");
                                setSearchQuery("");
                            }}
                            className={`min-h-[44px] px-3.5 text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${activeTab === "schedules"
                                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200/80 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium"
                                }`}
                        >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Jadwal ({initialSchedules.length})</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "tasks"}
                            onClick={() => {
                                setActiveTab("tasks");
                                setSearchQuery("");
                            }}
                            className={`min-h-[44px] px-3.5 text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${activeTab === "tasks"
                                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200/80 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium"
                                }`}
                        >
                            <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tugas ({initialTasks.length})</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "matrix"}
                            onClick={() => {
                                setActiveTab("matrix");
                                setSearchQuery("");
                            }}
                            className={`min-h-[44px] px-3.5 text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${activeTab === "matrix"
                                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold border border-zinc-200/80 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium"
                                }`}
                        >
                            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Matriks</span>
                        </button>
                    </div>

                    {activeTab !== "matrix" && (
                        <div className="relative flex-1 sm:max-w-xs">
                            <Search
                                className="w-4 h-4 text-zinc-600 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={
                                    activeTab === "schedules"
                                        ? "Cari mata kuliah, dosen, ruang..."
                                        : "Cari judul, mata kuliah, info..."
                                }
                                aria-label="Cari data"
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
                    )}
                </div>

                {activeTab === "schedules" && (
                    <section aria-labelledby="admin-heading-schedules" className="space-y-3">
                        <h2 id="admin-heading-schedules" className="sr-only">
                            Daftar Jadwal Kuliah
                        </h2>

                        <DayFilter
                            selectedDay={selectedDay}
                            onSelectDay={setSelectedDay}
                            scheduleCounts={scheduleCounts}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {displayedSchedules.length > 0 ? (
                                displayedSchedules.map((schedule) => (
                                    <ScheduleCard
                                        key={schedule.id}
                                        schedule={schedule}
                                        isToday={schedule.dayOfWeek === todayDayOfWeek}
                                        isAdmin={true}
                                        tasks={initialTasks}
                                        onToggleTask={handleToggleTask}
                                        onEdit={handleOpenEditSchedule}
                                        onDelete={handleDeleteSchedule}
                                    />
                                ))
                            ) : (
                                <div
                                    role="status"
                                    className="col-span-full p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-1.5"
                                >
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {searchQuery
                                            ? `Tidak ada mata kuliah yang cocok dengan "${searchQuery}".`
                                            : `Belum ada jadwal pada hari ${selectedDay === 0 ? "apa pun" : getDayName(selectedDay)}.`}
                                    </p>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Klik &ldquo;Tambah Jadwal&rdquo; di atas untuk menambahkan jadwal baru.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeTab === "tasks" && (
                    <section aria-labelledby="admin-heading-tasks" className="space-y-3">
                        <h2 id="admin-heading-tasks" className="sr-only">
                            Daftar Tugas Kuliah
                        </h2>

                        <div
                            className="inline-flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900"
                            role="tablist"
                            aria-label="Filter status tugas"
                        >
                            {[
                                { key: "all" as const, label: `Semua (${initialTasks.length})` },
                                { key: "active" as const, label: `Aktif (${activeTasks})` },
                                { key: "completed" as const, label: `Selesai (${completedTasks})` },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={taskFilter === tab.key}
                                    onClick={() => setTaskFilter(tab.key)}
                                    className={`min-h-[44px] px-3.5 rounded-lg text-xs transition-colors ${taskFilter === tab.key
                                        ? "bg-white dark:bg-zinc-800 font-semibold text-zinc-950 dark:text-white border border-zinc-200/80 dark:border-zinc-700"
                                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {displayedTasks.length > 0 ? (
                                displayedTasks.map((task) => (
                                    <TaskItem
                                        key={task.id}
                                        task={task}
                                        isAdmin={true}
                                        onToggle={handleToggleTask}
                                        onEdit={handleOpenEditTask}
                                        onDelete={handleDeleteTask}
                                    />
                                ))
                            ) : (
                                <div
                                    role="status"
                                    className="col-span-full p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 space-y-1.5"
                                >
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {searchQuery
                                            ? `Tidak ada tugas yang cocok dengan "${searchQuery}".`
                                            : "Belum ada tugas pada filter status ini."}
                                    </p>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Klik &ldquo;Tambah Tugas&rdquo; di atas untuk membagikan tugas baru.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeTab === "matrix" && (
                    <section aria-label="Matriks Jadwal Mingguan">
                        <WeeklyScheduleMatrix
                            schedules={initialSchedules}
                            tasks={initialTasks}
                            isAdmin={true}
                            onEdit={handleOpenEditSchedule}
                            onDelete={handleDeleteSchedule}
                        />
                    </section>
                )}

                <ScheduleFormModal
                    isOpen={scheduleModalOpen}
                    onClose={() => setScheduleModalOpen(false)}
                    onSuccess={() => {
                        showToast("Jadwal kuliah berhasil disimpan.", "success");
                        router.refresh();
                    }}
                    initialData={editingSchedule}
                    courses={availableCourses}
                />

                <TaskFormModal
                    isOpen={taskModalOpen}
                    onClose={() => setTaskModalOpen(false)}
                    onSuccess={() => {
                        showToast("Tugas berhasil disimpan.", "success");
                        router.refresh();
                    }}
                    initialData={editingTask}
                    courses={availableCourses}
                />

                <ConfirmModal
                    isOpen={pendingDelete !== null}
                    title={
                        pendingDelete?.type === "schedule"
                            ? "Hapus Jadwal Kuliah"
                            : "Hapus Tugas Kuliah"
                    }
                    message={
                        pendingDelete?.type === "schedule"
                            ? `Apakah Anda yakin ingin menghapus jadwal "${pendingDelete.label}"? Tindakan ini tidak dapat dibatalkan.`
                            : `Apakah Anda yakin ingin menghapus tugas "${pendingDelete?.label || ""}" beserta riwayat progres mahasiswa untuk tugas ini?`
                    }
                    confirmLabel="Ya, Hapus"
                    isProcessing={isDeleting}
                    onConfirm={handleConfirmDelete}
                    onClose={() => {
                        if (!isDeleting) setPendingDelete(null);
                    }}
                />
            </main>

            <footer className="w-full border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 text-center text-xs text-zinc-600 dark:text-zinc-400">
                    Panel Pengurus IF-04 · Semester Ganjil (Mahasiswa Baru)
                </div>
            </footer>
        </div>
    );
}

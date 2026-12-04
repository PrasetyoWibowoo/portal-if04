"use client";

import React, { useState } from "react";
import type { Task } from "@prisma/client";
import { createTask, updateTask } from "@/app/actions/tasks";
import { ModalShell } from "@/components/ModalShell";
import { CourseSelectField } from "@/components/admin/CourseSelectField";
import { APP_TIMEZONE, LMS_SUBMISSION_URL } from "@/lib/schedule-utils";
import { ExternalLink } from "lucide-react";

interface TaskFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    initialData?: Task | null;
    courses?: string[];
}

function getJakartaDateTimeParts(date: Date) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: APP_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);

    const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
    const hour = pick("hour") === "24" ? "00" : pick("hour");
    return {
        year: pick("year"),
        month: pick("month"),
        day: pick("day"),
        hour,
        minute: pick("minute"),
    };
}

function getDefaultDeadlineInput(initialData?: Task | null): string {
    if (initialData) {
        const p = getJakartaDateTimeParts(new Date(initialData.deadline));
        return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
    }
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const p = getJakartaDateTimeParts(tomorrow);
    return `${p.year}-${p.month}-${p.day}T23:59`;
}

function TaskFormBody({
    onClose,
    onSuccess,
    initialData,
    courses = [],
}: Omit<TaskFormModalProps, "isOpen">) {
    const [courseName, setCourseName] = useState(initialData?.courseName ?? "");
    const [title, setTitle] = useState(initialData?.title ?? "");
    const [description, setDescription] = useState(initialData?.description ?? "");
    const [deadline, setDeadline] = useState(() => getDefaultDeadlineInput(initialData));
    const [isCompleted, setIsCompleted] = useState(initialData?.isCompleted ?? false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!courseName.trim() || !title.trim() || !description.trim() || !deadline) {
            setError("Mohon lengkapi mata kuliah, judul, deskripsi, dan tenggat waktu.");
            return;
        }

        const normalizedInput = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(deadline)
            ? `${deadline}:00+07:00`
            : deadline;
        const parsedDeadline = new Date(normalizedInput);
        if (isNaN(parsedDeadline.getTime())) {
            setError("Format tenggat waktu tidak valid.");
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                courseName: courseName.trim(),
                title: title.trim(),
                description: description.trim(),
                deadline: parsedDeadline.toISOString(),
            };

            const res = initialData
                ? await updateTask(initialData.id, { ...payload, isCompleted })
                : await createTask(payload);

            if (res.success) {
                onSuccess();
                onClose();
            } else {
                setError(
                    res.error ||
                        (initialData ? "Gagal memperbarui tugas." : "Gagal membuat tugas baru.")
                );
            }
        } catch {
            setError("Terjadi kesalahan sistem. Silakan coba kembali.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {error && (
                <div
                    role="alert"
                    className="mx-4 sm:mx-5 mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300"
                >
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1"
            >
                <CourseSelectField
                    id="task-course"
                    courses={courses}
                    value={courseName}
                    onChange={setCourseName}
                    placeholder="Contoh: Algoritma dan Pemrograman 1"
                />

                <div>
                    <label
                        htmlFor="task-title"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                        Judul Tugas *
                    </label>
                    <input
                        id="task-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Tugas 03 - Rekursi & Pointer"
                        className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                </div>

                <div>
                    <label
                        htmlFor="task-desc"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                        Deskripsi / Petunjuk Pengerjaan *
                    </label>
                    <textarea
                        id="task-desc"
                        rows={3}
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Jelaskan instruksi tugas dan format pengumpulan..."
                        className="w-full p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 resize-none"
                    />
                </div>

                <div>
                    <label
                        htmlFor="task-deadline"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                        Tenggat Waktu (WIB) *
                    </label>
                    <input
                        id="task-deadline"
                        type="datetime-local"
                        required
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full h-11 px-3 font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                </div>

                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                        <p className="font-medium text-zinc-700 dark:text-zinc-300">
                            Link Pengumpulan Otomatis
                        </p>
                        <p className="font-mono text-zinc-600 dark:text-zinc-400 truncate">
                            {LMS_SUBMISSION_URL}
                        </p>
                    </div>
                    <a
                        href={LMS_SUBMISSION_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-2.5 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
                        aria-label="Buka LMS Telkom University"
                    >
                        <span>Buka LMS</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                </div>

                {initialData && (
                    <div>
                        <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer select-none text-xs text-zinc-800 dark:text-zinc-200">
                            <input
                                type="checkbox"
                                checked={isCompleted}
                                onChange={(e) => setIsCompleted(e.target.checked)}
                                className="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                            />
                            <span>Tandai tugas ini sudah selesai (arsip kelas)</span>
                        </label>
                    </div>
                )}

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="min-h-[44px] px-5 py-2 text-xs font-semibold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white rounded-lg transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                    >
                        {isLoading ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Tambahkan Tugas"}
                    </button>
                </div>
            </form>
        </>
    );
}

export function TaskFormModal({
    isOpen,
    onClose,
    onSuccess,
    initialData,
    courses = [],
}: TaskFormModalProps) {
    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titleId="task-modal-title"
            title={initialData ? "Edit Tugas Kuliah" : "Tambah Tugas Kuliah"}
        >
            <TaskFormBody
                key={`${initialData?.id ?? "new"}-${String(isOpen)}`}
                onClose={onClose}
                onSuccess={onSuccess}
                initialData={initialData}
                courses={courses}
            />
        </ModalShell>
    );
}

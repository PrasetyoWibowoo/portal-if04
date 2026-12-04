"use client";

import React, { useState } from "react";
import type { Schedule } from "@prisma/client";
import { createSchedule, updateSchedule } from "@/app/actions/schedules";
import { ModalShell } from "@/components/ModalShell";
import { CourseSelectField } from "@/components/admin/CourseSelectField";
import { DAYS_LIST, parseTimeToMinutes } from "@/lib/schedule-utils";

interface ScheduleFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    initialData?: Schedule | null;
    courses?: string[];
}

function ScheduleFormBody({
    onClose,
    onSuccess,
    initialData,
    courses = [],
}: Omit<ScheduleFormModalProps, "isOpen">) {
    const [courseName, setCourseName] = useState(initialData?.courseName ?? "");
    const [dayOfWeek, setDayOfWeek] = useState(initialData?.dayOfWeek ?? 1);
    const [startTime, setStartTime] = useState(initialData?.startTime ?? "08:00");
    const [endTime, setEndTime] = useState(initialData?.endTime ?? "10:30");
    const [room, setRoom] = useState(initialData?.room ?? "");
    const [lecturer, setLecturer] = useState(initialData?.lecturer ?? "");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!courseName.trim() || !room.trim() || !startTime || !endTime) {
            setError("Mohon lengkapi seluruh kolom wajib.");
            return;
        }

        if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
            setError("Jam selesai harus lebih lambat daripada jam mulai.");
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                courseName: courseName.trim(),
                dayOfWeek,
                startTime,
                endTime,
                room: room.trim(),
                lecturer: lecturer.trim() || undefined,
            };

            const res = initialData
                ? await updateSchedule(initialData.id, payload)
                : await createSchedule(payload);

            if (res.success) {
                onSuccess();
                onClose();
            } else {
                setError(
                    res.error ||
                        (initialData ? "Gagal memperbarui jadwal." : "Gagal menambahkan jadwal.")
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

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
                <CourseSelectField
                    id="schedule-course"
                    courses={courses}
                    value={courseName}
                    onChange={setCourseName}
                    placeholder="Contoh: Algoritma dan Pemrograman 1"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label
                            htmlFor="schedule-day"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                        >
                            Hari *
                        </label>
                        <select
                            id="schedule-day"
                            value={dayOfWeek}
                            onChange={(e) => setDayOfWeek(Number(e.target.value))}
                            className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        >
                            {DAYS_LIST.map((opt) => (
                                <option key={opt.day} value={opt.day}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="schedule-room"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                        >
                            Ruangan / Lokasi *
                        </label>
                        <input
                            id="schedule-room"
                            type="text"
                            required
                            value={room}
                            onChange={(e) => setRoom(e.target.value)}
                            placeholder="Contoh: Ruang 201"
                            className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label
                            htmlFor="schedule-start"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                        >
                            Jam Mulai *
                        </label>
                        <input
                            id="schedule-start"
                            type="text"
                            required
                            pattern="^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            placeholder="08:00"
                            className="w-full h-11 px-3 font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="schedule-end"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                        >
                            Jam Selesai *
                        </label>
                        <input
                            id="schedule-end"
                            type="text"
                            required
                            pattern="^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            placeholder="10:30"
                            className="w-full h-11 px-3 font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        />
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="schedule-lecturer"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                        Nama Dosen (Opsional)
                    </label>
                    <input
                        id="schedule-lecturer"
                        type="text"
                        value={lecturer}
                        onChange={(e) => setLecturer(e.target.value)}
                        placeholder="Contoh: Dr. Budi Santoso, M.Kom"
                        className="w-full h-11 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                </div>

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
                        {isLoading ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Tambahkan Jadwal"}
                    </button>
                </div>
            </form>
        </>
    );
}

export function ScheduleFormModal({
    isOpen,
    onClose,
    onSuccess,
    initialData,
    courses = [],
}: ScheduleFormModalProps) {
    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titleId="schedule-modal-title"
            title={initialData ? "Edit Jadwal Kuliah" : "Tambah Jadwal Kuliah"}
        >
            <ScheduleFormBody
                key={`${initialData?.id ?? "new"}-${String(isOpen)}`}
                onClose={onClose}
                onSuccess={onSuccess}
                initialData={initialData}
                courses={courses}
            />
        </ModalShell>
    );
}

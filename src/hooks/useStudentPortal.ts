"use client";

import { useState, useMemo, useEffect, useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Task } from "@prisma/client";
import { useToast } from "@/components/Toast";
import { applyStudentProgressToTasks } from "@/lib/schedule-utils";
import { useIsSplashActive } from "@/components/SplashScreen";
import {
    toggleStudentTaskProgress,
    type StudentProfileDTO,
} from "@/app/actions/student";

const DISMISSED_PROMPT_KEY = "if04_dismissed_name_prompt";
const DISMISSED_EVENT = "if04-dismiss-prompt-change";
const emptySubscribe = () => () => {};

function getDismissedSnapshot(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return window.sessionStorage.getItem(DISMISSED_PROMPT_KEY) === "1";
    } catch {
        return false;
    }
}

function subscribeDismissed(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    window.addEventListener(DISMISSED_EVENT, callback);
    return () => window.removeEventListener(DISMISSED_EVENT, callback);
}

function setDismissedStorage(dismissed: boolean) {
    try {
        if (dismissed) {
            window.sessionStorage.setItem(DISMISSED_PROMPT_KEY, "1");
        } else {
            window.sessionStorage.removeItem(DISMISSED_PROMPT_KEY);
        }
        window.dispatchEvent(new Event(DISMISSED_EVENT));
    } catch {
        // Abaikan jika sessionStorage dibatasi browser
    }
}

/**
 * Mengelola state sesi mahasiswa, progres tugas tersinkron ke server,
 * dan dialog masuk/daftar profil pada seluruh halaman publik.
 */
export function useStudentPortal(
    initialTasks: Task[],
    initialStudent: StudentProfileDTO | null
) {
    const router = useRouter();
    const { showToast } = useToast();

    const isMounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );
    const hasDismissedPrompt = useSyncExternalStore(
        subscribeDismissed,
        getDismissedSnapshot,
        () => false
    );
    const isSplashActive = useIsSplashActive();

    const [student, setStudent] = useState<StudentProfileDTO | null>(initialStudent);
    const [manualNameModalOpen, setManualNameModalOpen] = useState(false);
    const [nameModalNotice, setNameModalNotice] = useState<string | null>(null);
    const [nowMs, setNowMs] = useState<number | null>(null);

    // Sinkronkan state profil apabila server prop berubah (mis. navigasi back/refresh lintas rute)
    useEffect(() => {
        const syncId = window.setTimeout(() => {
            setStudent(initialStudent);
        }, 0);
        return () => window.clearTimeout(syncId);
    }, [initialStudent]);

    useEffect(() => {
        const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
        const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
        };
    }, []);

    const showNameModal =
        manualNameModalOpen ||
        (isMounted && !isSplashActive && !student && !hasDismissedPrompt);

    const effectiveTasks = useMemo(
        () => applyStudentProgressToTasks(initialTasks, student?.progressMap),
        [initialTasks, student]
    );

    const openNameModal = useCallback((notice: string | null = null) => {
        setNameModalNotice(notice);
        setManualNameModalOpen(true);
    }, []);

    const handleCloseNameModal = useCallback(() => {
        setManualNameModalOpen(false);
        setNameModalNotice(null);
        setDismissedStorage(true);
    }, []);

    const handleToggleTask = useCallback(
        async (id: string, currentStatus: boolean) => {
            if (!student) {
                openNameModal(
                    "Masuk atau buat profil dengan Nama dan PIN agar progres centang tugas tersimpan permanen di server."
                );
                return;
            }

            const targetTask = effectiveTasks.find((t) => t.id === id);
            const nextStatus = !currentStatus;
            const previousMap = { ...student.progressMap };

            setStudent({
                ...student,
                progressMap: {
                    ...student.progressMap,
                    [id]: nextStatus,
                },
            });

            const res = await toggleStudentTaskProgress(id, nextStatus);
            if (res.success) {
                if (nextStatus) {
                    showToast(
                        `Tugas "${targetTask?.title || "Kuliah"}" ditandai selesai & tersimpan ke akun.`,
                        "success"
                    );
                } else {
                    showToast(
                        `Tugas "${targetTask?.title || "Kuliah"}" dikembalikan ke daftar aktif.`,
                        "default"
                    );
                }
            } else {
                setStudent({
                    ...student,
                    progressMap: previousMap,
                });
                showToast(res.error || "Gagal menyimpan progres tugas.", "error");
            }
        },
        [student, effectiveTasks, openNameModal, showToast]
    );

    const handleStudentAuthSuccess = useCallback(
        (nextStudent: StudentProfileDTO, mode: "login" | "register") => {
            setStudent(nextStudent);
            setManualNameModalOpen(false);
            setNameModalNotice(null);
            setDismissedStorage(false);
            showToast(
                mode === "register"
                    ? `Profil "${nextStudent.displayName}" dibuat. Progres tugas Anda kini tersimpan di server.`
                    : `Selamat datang kembali, ${nextStudent.displayName}!`,
                "success"
            );
            router.refresh();
        },
        [router, showToast]
    );

    const handleStudentLoggedOut = useCallback(() => {
        setStudent(null);
        setManualNameModalOpen(false);
        setNameModalNotice(null);
        setDismissedStorage(true);
        showToast("Anda telah keluar dari profil mahasiswa.", "default");
        router.refresh();
    }, [router, showToast]);

    return {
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
    };
}

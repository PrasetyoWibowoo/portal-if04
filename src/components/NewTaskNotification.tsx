"use client";

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Schedule, Task } from "@prisma/client";
import { AnimatePresence, m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import {
    APP_TIMEZONE,
    LMS_SUBMISSION_URL,
    getIsoDayOfWeek,
    getMinutesInJakarta,
    parseTimeToMinutes,
} from "@/lib/schedule-utils";
import {
    Bell,
    BellRing,
    AlertTriangle,
    ClipboardList,
    CheckCheck,
    X,
    ExternalLink,
    Calendar,
    Clock,
    MapPin,
    ArrowRight,
} from "lucide-react";

interface NewTaskNotificationProps {
    tasks: Task[];
    schedules?: Schedule[];
}

const SEEN_TASKS_KEY = "if04_seen_task_ids";
const NOTIFIED_EVENTS_KEY = "if04_notified_events_v1";
const NOTIF_ENABLED_KEY = "if04_browser_notif_enabled";
const SEEN_EVENT = "if04-seen-tasks-change";
const NOTIF_PREF_EVENT = "if04-notif-pref-change";

function getSeenSnapshot(): string {
    if (typeof window === "undefined") return "[]";
    try {
        return window.localStorage.getItem(SEEN_TASKS_KEY) || "[]";
    } catch {
        return "[]";
    }
}

function subscribeSeen(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === SEEN_TASKS_KEY) callback();
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(SEEN_EVENT, callback);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(SEEN_EVENT, callback);
    };
}

function getNotifPrefSnapshot(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return window.localStorage.getItem(NOTIF_ENABLED_KEY) === "1";
    } catch {
        return false;
    }
}

function subscribeNotifPref(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === NOTIF_ENABLED_KEY) callback();
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(NOTIF_PREF_EVENT, callback);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(NOTIF_PREF_EVENT, callback);
    };
}

function readNotifiedIds(): Set<string> {
    try {
        const raw = window.localStorage.getItem(NOTIFIED_EVENTS_KEY) || "[]";
        const parsed = JSON.parse(raw);
        return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
        return new Set();
    }
}

function saveNotifiedIds(ids: Set<string>) {
    try {
        const trimmed = Array.from(ids).slice(-120);
        window.localStorage.setItem(NOTIFIED_EVENTS_KEY, JSON.stringify(trimmed));
    } catch {
        // Abaikan kegagalan storage
    }
}

async function dispatchOsNotification(title: string, body: string, tag: string, url: string) {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const options: NotificationOptions = {
        body,
        tag,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url },
    };

    try {
        if ("serviceWorker" in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg && "showNotification" in reg) {
                await reg.showNotification(title, options);
                return;
            }
        }
        new Notification(title, options);
    } catch {
        // Abaikan jika browser membatasi notifikasi
    }
}

const emptySubscribe = () => () => {};

export function NewTaskNotification({ tasks, schedules = [] }: NewTaskNotificationProps) {
    const prefersReducedMotion = useSafeReducedMotion();
    const seenRaw = useSyncExternalStore(subscribeSeen, getSeenSnapshot, () => "[]");
    const notifEnabledPref = useSyncExternalStore(
        subscribeNotifPref,
        getNotifPrefSnapshot,
        () => false
    );
    const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
    const [nowMs, setNowMs] = useState<number | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const notificationSupported =
        isMounted && typeof window !== "undefined" && "Notification" in window;
    const permissionGranted =
        notificationSupported && Notification.permission === "granted";
    const permissionDenied =
        notificationSupported && Notification.permission === "denied";
    const isAlertsActive = notifEnabledPref && permissionGranted;

    useEffect(() => {
        const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
        const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
        };
    }, []);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleKeyDown);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const seenTaskIds = useMemo<string[]>(() => {
        try {
            const parsed = JSON.parse(seenRaw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }, [seenRaw]);

    const classAlerts = useMemo(() => {
        if (nowMs === null || schedules.length === 0) return [];
        const now = new Date(nowMs);
        const today = getIsoDayOfWeek(now);
        const nowMinutes = getMinutesInJakarta(now);
        const dateKey = new Intl.DateTimeFormat("en-CA", {
            timeZone: APP_TIMEZONE,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(now);

        return schedules
            .filter((s) => s.dayOfWeek === today)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
            .map((s) => {
                const startMins = parseTimeToMinutes(s.startTime);
                const endMins = parseTimeToMinutes(s.endTime);
                if (nowMinutes >= startMins && nowMinutes < endMins) {
                    return {
                        id: `ongoing:${dateKey}:${s.id}`,
                        kind: "ongoing" as const,
                        schedule: s,
                        mins: endMins - nowMinutes,
                        dayOfWeek: today,
                    };
                }
                if (startMins > nowMinutes && startMins - nowMinutes <= 45) {
                    return {
                        id: `soon:${dateKey}:${s.id}`,
                        kind: "soon" as const,
                        schedule: s,
                        mins: startMins - nowMinutes,
                        dayOfWeek: today,
                    };
                }
                return null;
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);
    }, [schedules, nowMs]);

    const newUnseenTasks = useMemo(() => {
        if (!isMounted) return [];
        return tasks.filter((task) => !task.isCompleted && !seenTaskIds.includes(task.id));
    }, [tasks, seenTaskIds, isMounted]);

    const urgentTasks = useMemo(() => {
        if (nowMs === null) return [];
        return tasks.filter((task) => {
            if (task.isCompleted) return false;
            const deadlineTime = new Date(task.deadline).getTime();
            const diffHours = (deadlineTime - nowMs) / (1000 * 60 * 60);
            return diffHours > 0 && diffHours <= 24;
        });
    }, [tasks, nowMs]);

    const notificationCount = useMemo(() => {
        const uniqueTaskIds = new Set([
            ...newUnseenTasks.map((t) => t.id),
            ...urgentTasks.map((t) => t.id),
        ]);
        return uniqueTaskIds.size + classAlerts.length;
    }, [newUnseenTasks, urgentTasks, classAlerts]);

    // Kirim notifikasi OS / PWA (sekali per kejadian) bila pengguna mengaktifkan toggle
    useEffect(() => {
        if (!isAlertsActive || nowMs === null) return;

        const notified = readNotifiedIds();
        let changed = false;

        for (const alert of classAlerts) {
            if (alert.kind === "soon" && alert.mins <= 30 && !notified.has(alert.id)) {
                notified.add(alert.id);
                changed = true;
                void dispatchOsNotification(
                    `${alert.mins} mnt lagi: ${alert.schedule.courseName}`,
                    `Ruang ${alert.schedule.room} | ${alert.schedule.startTime} - ${alert.schedule.endTime} WIB`,
                    alert.id,
                    `/jadwal?hari=${alert.dayOfWeek}`
                );
            }
        }

        for (const task of urgentTasks) {
            const key = `urgent:${task.id}`;
            if (!notified.has(key)) {
                notified.add(key);
                changed = true;
                void dispatchOsNotification(
                    `Deadline < 24 jam: ${task.title}`,
                    `${task.courseName} | Kumpulkan sebelum batas waktu`,
                    key,
                    "/tugas"
                );
            }
        }

        for (const task of newUnseenTasks) {
            const key = `new:${task.id}`;
            if (!notified.has(key)) {
                notified.add(key);
                changed = true;
                void dispatchOsNotification(
                    `Tugas baru IF-04: ${task.title}`,
                    `${task.courseName}`,
                    key,
                    "/tugas"
                );
            }
        }

        if (changed) {
            saveNotifiedIds(notified);
        }
    }, [isAlertsActive, classAlerts, urgentTasks, newUnseenTasks, nowMs]);

    const markAllAsSeen = () => {
        const allIds = tasks.map((t) => t.id);
        try {
            window.localStorage.setItem(SEEN_TASKS_KEY, JSON.stringify(allIds));
            window.dispatchEvent(new Event(SEEN_EVENT));
        } catch {
            // Abaikan kegagalan storage
        }
    };

    const handleToggleBrowserNotifications = async () => {
        if (!notificationSupported) {
            setNotifFeedback("Browser ini belum mendukung notifikasi web.");
            return;
        }

        if (isAlertsActive) {
            try {
                window.localStorage.setItem(NOTIF_ENABLED_KEY, "0");
                window.dispatchEvent(new Event(NOTIF_PREF_EVENT));
                setNotifFeedback("Notifikasi perangkat dimatikan.");
            } catch {
                // Abaikan
            }
            return;
        }

        try {
            const perm =
                Notification.permission === "granted"
                    ? "granted"
                    : await Notification.requestPermission();
            if (perm === "granted") {
                window.localStorage.setItem(NOTIF_ENABLED_KEY, "1");
                window.dispatchEvent(new Event(NOTIF_PREF_EVENT));
                setNotifFeedback("Notifikasi aktif untuk kelas segera & tugas mendesak.");
                void dispatchOsNotification(
                    "Notifikasi IF-04 Aktif",
                    "Anda akan diingatkan saat kelas hampir mulai dan ada tugas mendekati deadline.",
                    "if04-notif-enabled",
                    "/"
                );
            } else {
                window.localStorage.setItem(NOTIF_ENABLED_KEY, "0");
                window.dispatchEvent(new Event(NOTIF_PREF_EVENT));
                setNotifFeedback(
                    "Izin notifikasi ditolak. Aktifkan lewat pengaturan izin situs browser."
                );
            }
        } catch {
            setNotifFeedback("Gagal meminta izin notifikasi.");
        }
    };

    const formatDeadline = (dateStr: Date | string) => {
        const d = new Date(dateStr);
        return new Intl.DateTimeFormat("id-ID", {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: APP_TIMEZONE,
        }).format(d);
    };

    const hasTaskUnread = newUnseenTasks.length > 0 || urgentTasks.length > 0;

    return (
        <div className="relative inline-block" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                className={`relative w-11 h-11 rounded-lg border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${notificationCount > 0
                    ? "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                title={
                    notificationCount > 0
                        ? `${notificationCount} pengingat aktif IF-04`
                        : "Pusat Notifikasi Jadwal & Tugas"
                }
                aria-label={`Notifikasi kelas dan tugas: ${notificationCount} pengingat`}
            >
                {isAlertsActive ? (
                    <BellRing className="w-4 h-4" aria-hidden="true" />
                ) : (
                    <Bell className="w-4 h-4" aria-hidden="true" />
                )}

                {notificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-[11px] font-bold text-white tabular-nums leading-none">
                        {notificationCount > 9 ? "9+" : notificationCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <m.div
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl z-50 overflow-hidden origin-top-right"
                        role="dialog"
                        aria-label="Pusat Notifikasi Kelas & Tugas"
                    >
                    <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 bg-zinc-50 dark:bg-zinc-950/60">
                        <div>
                            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                Notifikasi IF-04
                            </h3>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                {notificationCount} pengingat jadwal &amp; tugas aktif
                            </p>
                        </div>

                        <div className="flex items-center gap-1">
                            {hasTaskUnread && (
                                <button
                                    type="button"
                                    onClick={markAllAsSeen}
                                    className="min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-100 inline-flex items-center gap-1.5 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                                    title="Tandai semua tugas telah dibaca"
                                >
                                    <CheckCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                    <span>Dibaca</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                                aria-label="Tutup notifikasi"
                            >
                                <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    {notificationSupported && (
                        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col gap-1.5">
                            <button
                                type="button"
                                onClick={handleToggleBrowserNotifications}
                                className={`w-full min-h-[44px] px-3 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center justify-between gap-2 ${
                                    isAlertsActive
                                        ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20"
                                        : "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                }`}
                            >
                                <span className="inline-flex items-center gap-2">
                                    <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                        {isAlertsActive
                                            ? "Notifikasi Perangkat Aktif"
                                            : permissionDenied
                                                ? "Izin Notifikasi Diblokir Browser"
                                                : "Aktifkan Notifikasi Perangkat"}
                                    </span>
                                </span>
                                <span className="font-mono text-[11px]">
                                    {isAlertsActive ? "ON" : "OFF"}
                                </span>
                            </button>
                            {notifFeedback && (
                                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                    {notifFeedback}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="max-h-[340px] overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800 px-4">
                        {classAlerts.length > 0 && (
                            <div className="py-3 space-y-2">
                                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                    <span className="flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                        Pengingat Kelas Hari Ini
                                    </span>
                                    <span className="font-mono text-xs tabular-nums">
                                        {classAlerts.length}
                                    </span>
                                </div>
                                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                    {classAlerts.map((alert) => (
                                        <li key={alert.id} className="py-2 text-xs space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {alert.schedule.courseName}
                                                </span>
                                                <span
                                                    className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[11px] font-semibold ${
                                                        alert.kind === "ongoing"
                                                            ? "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300"
                                                            : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                                                    }`}
                                                >
                                                    {alert.kind === "ongoing"
                                                        ? `Sisa ${alert.mins}m`
                                                        : `${alert.mins}m lagi`}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                                                <span className="inline-flex items-center gap-1 font-mono">
                                                    <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                    {alert.schedule.room} | {alert.schedule.startTime} - {alert.schedule.endTime}
                                                </span>
                                                <Link
                                                    href={`/jadwal?hari=${alert.dayOfWeek}`}
                                                    onClick={() => setIsOpen(false)}
                                                    className="min-h-[44px] px-2 -my-2 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
                                                >
                                                    <span>Lihat</span>
                                                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                                </Link>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {urgentTasks.length > 0 && (
                            <div className="py-3 space-y-2">
                                <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-300">
                                    <span className="flex items-center gap-1.5">
                                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                        {"Deadline < 24 Jam"}
                                    </span>
                                    <span className="font-mono text-xs tabular-nums">
                                        {urgentTasks.length}
                                    </span>
                                </div>
                                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                    {urgentTasks.map((t) => (
                                        <li key={`urgent-${t.id}`} className="py-2 text-xs space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {t.title}
                                                </span>
                                                <span className="shrink-0 text-[11px] font-mono text-rose-700 dark:text-rose-300">
                                                    {t.courseName}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                                                <span className="flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300">
                                                    <Calendar className="w-3 h-3" aria-hidden="true" />
                                                    {formatDeadline(t.deadline)}
                                                </span>
                                                <a
                                                    href={t.submissionUrl?.trim() || LMS_SUBMISSION_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="min-h-[44px] px-2 -my-2 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
                                                >
                                                    <span>Kumpul</span>
                                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                                </a>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {newUnseenTasks.length > 0 && (
                            <div className="py-3 space-y-2">
                                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                    <span className="flex items-center gap-1.5">
                                        <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                                        Tugas Belum Diperiksa
                                    </span>
                                    <span className="font-mono text-xs tabular-nums">
                                        {newUnseenTasks.length}
                                    </span>
                                </div>
                                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                    {newUnseenTasks.map((t) => (
                                        <li key={`new-${t.id}`} className="py-2 text-xs space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {t.title}
                                                </span>
                                                <span className="shrink-0 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                                                    {t.courseName}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" aria-hidden="true" />
                                                    {formatDeadline(t.deadline)}
                                                </span>
                                                <a
                                                    href={t.submissionUrl?.trim() || LMS_SUBMISSION_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="min-h-[44px] px-2 -my-2 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
                                                >
                                                    <span>Kumpul</span>
                                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                                </a>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {classAlerts.length === 0 &&
                            urgentTasks.length === 0 &&
                            newUnseenTasks.length === 0 && (
                                <div className="py-8 text-center space-y-1.5">
                                    <CheckCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" aria-hidden="true" />
                                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        Tidak ada pengingat mendesak
                                    </p>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Semua jadwal dekat dan tugas aktif IF-04 sudah Anda periksa.
                                    </p>
                                </div>
                            )}
                    </div>

                    <div className="px-4 py-2 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 flex items-center justify-between gap-2 text-xs">
                        <Link
                            href="/jadwal"
                            onClick={() => setIsOpen(false)}
                            className="min-h-[44px] px-2 inline-flex items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
                        >
                            <span>Jadwal</span>
                        </Link>
                        <Link
                            href="/tugas"
                            onClick={() => setIsOpen(false)}
                            className="min-h-[44px] px-2 inline-flex items-center gap-1 font-semibold text-zinc-900 dark:text-zinc-100 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                        >
                            <span>Ke Halaman Tugas</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                    </m.div>
                )}
            </AnimatePresence>
        </div>
    );
}

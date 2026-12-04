"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { Task } from "@prisma/client";
import {
    CheckCircle2,
    Calendar,
    ExternalLink,
    AlertCircle,
    Copy,
    Share2,
    Edit2,
    Trash2,
    BookOpen,
    Circle,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import {
    copyToClipboard,
    formatFullDeadlineJakarta,
    getTaskUrgency,
    LMS_SUBMISSION_URL,
} from "@/lib/schedule-utils";

interface TaskItemProps {
    task: Task;
    isAdmin?: boolean;
    onToggle?: (id: string, currentStatus: boolean) => void;
    onEdit?: (task: Task) => void;
    onDelete?: (id: string) => void;
}

export const TaskItem = React.memo(function TaskItem({
    task,
    isAdmin = false,
    onToggle,
    onEdit,
    onDelete,
}: TaskItemProps) {
    const { showToast } = useToast();
    const [nowMs, setNowMs] = useState<number | null>(null);

    useEffect(() => {
        const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
        const intervalId = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initId);
            window.clearInterval(intervalId);
        };
    }, []);

    const urgency = useMemo(
        () => getTaskUrgency(task.deadline, task.isCompleted, nowMs),
        [task.deadline, task.isCompleted, nowMs]
    );

    const formattedDeadline = useMemo(
        () => formatFullDeadlineJakarta(task.deadline),
        [task.deadline]
    );

    const handleCopyTask = async () => {
        const text = `TUGAS: ${task.title}\nMatkul: ${task.courseName}\nDeadline: ${formattedDeadline} WIB\n${task.description ? `Info: ${task.description}\n` : ""}Kumpul di LMS: ${LMS_SUBMISSION_URL}`;
        const ok = await copyToClipboard(text);
        if (ok) {
            showToast("Detail tugas berhasil disalin.", "success");
        } else {
            showToast("Gagal menyalin ke clipboard.", "error");
        }
    };

    const handleShareWA = () => {
        const text = `*Pengingat Tugas IF-04*\n*${task.title}* (${task.courseName})\nDeadline: ${formattedDeadline} WIB\nKumpul di LMS: ${LMS_SUBMISSION_URL}`;
        window.open(
            `https://wa.me/?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    return (
        <article
            className={`rounded-xl border p-3.5 sm:p-4 transition-colors hover-lift ${task.isCompleted
                ? "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 opacity-80"
                : urgency.level === "urgent" || urgency.level === "overdue"
                    ? "border-rose-500/35 bg-rose-500/[0.04] dark:bg-rose-950/20"
                    : urgency.level === "soon"
                        ? "border-amber-500/35 bg-amber-500/[0.04] dark:bg-amber-950/15"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                }`}
        >
            <div className="flex items-start gap-2">
                <button
                    type="button"
                    onClick={() => onToggle?.(task.id, task.isCompleted)}
                    className="min-w-[44px] min-h-[44px] -mt-2 -ml-2 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 check-bounce"
                    aria-label={
                        task.isCompleted
                            ? `Tandai "${task.title}" belum selesai`
                            : `Tandai "${task.title}" selesai`
                    }
                >
                    {task.isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                        <Circle className="w-5 h-5" aria-hidden="true" />
                    )}
                </button>

                <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            <BookOpen className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                            <span>{task.courseName}</span>
                        </span>

                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] ${urgency.badgeClass}`}>
                            {(urgency.level === "urgent" || urgency.level === "overdue") && (
                                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{urgency.label}</span>
                        </span>
                    </div>

                    <h3
                        className={`text-base font-bold tracking-tight text-balance ${task.isCompleted
                            ? "line-through text-zinc-600 dark:text-zinc-400"
                            : "text-zinc-950 dark:text-zinc-50"
                            }`}
                    >
                        {task.title}
                    </h3>

                    {task.description && (
                        <p
                            className={`text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed ${task.isCompleted ? "line-through" : ""
                                }`}
                        >
                            {task.description}
                        </p>
                    )}

                    <div className="pt-1.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap text-xs">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Deadline: {formattedDeadline} WIB</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                            <a
                                href={LMS_SUBMISSION_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] px-3 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-500/12 hover:bg-emerald-500/20 dark:text-emerald-300 transition-colors inline-flex items-center gap-1"
                            >
                                <span>Kumpul</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>

                            <button
                                type="button"
                                onClick={handleCopyTask}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                title="Salin info tugas"
                                aria-label={`Salin info ${task.title}`}
                            >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>

                            <button
                                type="button"
                                onClick={handleShareWA}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-500/12 transition-colors"
                                title="Bagikan ke WhatsApp"
                                aria-label={`Bagikan ${task.title} ke WhatsApp`}
                            >
                                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>

                            {isAdmin && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => onEdit?.(task)}
                                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                        title="Edit tugas"
                                        aria-label={`Edit ${task.title}`}
                                    >
                                        <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDelete?.(task.id)}
                                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-rose-700 hover:text-rose-800 dark:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                        title="Hapus tugas"
                                        aria-label={`Hapus ${task.title}`}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </article>
    );
});

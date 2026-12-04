"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { Task } from "@prisma/client";
import { Share2, Copy, Check, ExternalLink } from "lucide-react";
import { ModalShell } from "@/components/ModalShell";
import { APP_TIMEZONE, copyToClipboard, LMS_SUBMISSION_URL } from "@/lib/schedule-utils";

interface WhatsAppExportModalProps {
    tasks: Task[];
    classNameCode?: string;
    isOpen: boolean;
    onClose: () => void;
}

const emptySubscribe = () => () => {};

export function WhatsAppExportModal({
    tasks,
    classNameCode = "IF-04",
    isOpen,
    onClose,
}: WhatsAppExportModalProps) {
    const [copied, setCopied] = useState(false);
    const [includeCompleted, setIncludeCompleted] = useState(false);
    const [exportNowMs, setExportNowMs] = useState<number | null>(null);
    const copiedTimerRef = useRef<number | null>(null);

    const origin = useSyncExternalStore(
        emptySubscribe,
        () => window.location.origin,
        () => ""
    );

    useEffect(() => {
        if (!isOpen) return;
        const id = window.setTimeout(() => {
            setExportNowMs(Date.now());
        }, 0);
        return () => window.clearTimeout(id);
    }, [isOpen]);

    useEffect(() => {
        return () => {
            if (copiedTimerRef.current !== null) {
                window.clearTimeout(copiedTimerRef.current);
            }
        };
    }, []);

    const messageText = useMemo(() => {
        const filtered = includeCompleted
            ? tasks
            : tasks.filter((t) => !t.isCompleted);

        const dateLabel =
            exportNowMs !== null
                ? new Intl.DateTimeFormat("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: APP_TIMEZONE,
                  }).format(new Date(exportNowMs))
                : "Hari ini";

        let text = `*REKAP TUGAS KELAS ${classNameCode}*\n`;
        text += `_${dateLabel}_\n\n`;

        if (filtered.length === 0) {
            text += `Tidak ada tugas aktif saat ini. Semua tugas telah selesai.\n\n`;
        } else {
            filtered.forEach((task, index) => {
                const d = new Date(task.deadline);
                const deadlineStr = new Intl.DateTimeFormat("id-ID", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: APP_TIMEZONE,
                }).format(d);

                text += `${index + 1}. *[${task.courseName}]* ${task.title}\n`;
                text += `   Deadline: ${deadlineStr} WIB\n`;
                if (task.description) {
                    const cleanDesc = task.description.split("\n").join(" ");
                    text += `   Catatan: ${cleanDesc}\n`;
                }
                if (task.isCompleted) {
                    text += `   Status: Selesai\n`;
                }
                text += `\n`;
            });
        }

        text += `Kumpul Tugas (LMS): ${LMS_SUBMISSION_URL}`;
        if (origin) {
            text += `\nPortal Kelas IF-04: ${origin}`;
        }

        return text;
    }, [tasks, classNameCode, includeCompleted, exportNowMs, origin]);

    const handleCopy = useCallback(async () => {
        const ok = await copyToClipboard(messageText);
        if (ok) {
            setCopied(true);
            if (copiedTimerRef.current !== null) {
                window.clearTimeout(copiedTimerRef.current);
            }
            copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
        }
    }, [messageText]);

    const handleOpenWhatsApp = useCallback(() => {
        const encoded = encodeURIComponent(messageText);
        window.open(`https://api.whatsapp.com/send?text=${encoded}`, "_blank", "noopener,noreferrer");
    }, [messageText]);

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titleId="wa-modal-title"
            title="Ekspor Rekap Tugas (WhatsApp)"
            subtitle="Format teks siap tempel untuk grup kelas"
            headerIcon={
                <div className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                </div>
            }
        >
            <div className="px-4 sm:px-5 py-2.5 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 text-xs">
                <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer select-none text-zinc-800 dark:text-zinc-200">
                    <input
                        type="checkbox"
                        checked={includeCompleted}
                        onChange={(e) => setIncludeCompleted(e.target.checked)}
                        className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Sertakan tugas yang sudah selesai</span>
                </label>

                <span className="text-zinc-600 dark:text-zinc-400 font-mono text-xs tabular-nums shrink-0">
                    {messageText.length} karakter
                </span>
            </div>

            <div className="p-4 sm:p-5 flex-1 overflow-y-auto">
                <pre className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-xs text-zinc-900 dark:text-zinc-100 font-mono whitespace-pre-wrap break-words leading-relaxed select-all">
                    {messageText}
                </pre>
            </div>

            <div className="p-4 sm:p-5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <button
                    type="button"
                    onClick={handleOpenWhatsApp}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-500/12 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20 transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>Buka di WhatsApp</span>
                </button>

                <button
                    type="button"
                    onClick={handleCopy}
                    className={`min-h-[44px] px-5 py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 ${copied
                        ? "bg-emerald-700 text-white focus-visible:outline-emerald-700"
                        : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                        }`}
                >
                    {copied ? (
                        <>
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>Tersalin ke Clipboard</span>
                        </>
                    ) : (
                        <>
                            <Copy className="w-4 h-4" aria-hidden="true" />
                            <span>Salin Teks Rekap</span>
                        </>
                    )}
                </button>
            </div>
        </ModalShell>
    );
}

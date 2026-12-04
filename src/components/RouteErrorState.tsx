"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface RouteErrorStateProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
    showHomeLink?: boolean;
}

export function RouteErrorState({
    title = "Gagal memuat data portal",
    message = "Terjadi kendala saat mengambil data jadwal atau tugas dari server. Silakan muat ulang.",
    onRetry,
    showHomeLink = false,
}: RouteErrorStateProps) {
    return (
        <div
            role="alert"
            className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 p-5 sm:p-6 space-y-3"
        >
            <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                    <h2 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                        {title}
                    </h2>
                    <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-300 leading-relaxed">
                        {message}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 inline-flex items-center gap-2 transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Muat Ulang</span>
                    </button>
                )}
                {showHomeLink && (
                    <Link
                        href="/"
                        className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center transition-colors"
                    >
                        Kembali ke Beranda
                    </Link>
                )}
            </div>
        </div>
    );
}

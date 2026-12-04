"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { ModalShell } from "@/components/ModalShell";

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    isProcessing?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

/**
 * Dialog konfirmasi destruktif yang konsisten dengan tema, focus-trap, dan aksesibilitas.
 */
export function ConfirmModal({
    isOpen,
    title,
    message,
    confirmLabel = "Hapus",
    isProcessing = false,
    onConfirm,
    onClose,
}: ConfirmModalProps) {
    return (
        <ModalShell
            isOpen={isOpen}
            onClose={isProcessing ? () => {} : onClose}
            titleId="confirm-modal-title"
            title={title}
            headerIcon={
                <div className="w-8 h-8 rounded-lg bg-rose-500/12 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
            }
        >
            <div className="p-4 sm:p-5 space-y-4">
                <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {message}
                </p>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isProcessing}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isProcessing}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 rounded-lg transition-colors disabled:opacity-50"
                    >
                        {isProcessing ? "Memproses..." : confirmLabel}
                    </button>
                </div>
            </div>
        </ModalShell>
    );
}

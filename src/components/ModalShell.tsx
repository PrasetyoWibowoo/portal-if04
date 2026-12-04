"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, m } from "framer-motion";
import { X } from "lucide-react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

interface ModalShellProps {
    isOpen: boolean;
    onClose: () => void;
    titleId: string;
    title: string;
    subtitle?: string;
    headerIcon?: React.ReactNode;
    children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ModalShell({
    isOpen,
    onClose,
    titleId,
    title,
    subtitle,
    headerIcon,
    children,
}: ModalShellProps) {
    const prefersReducedMotion = useSafeReducedMotion();
    const dialogRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!isOpen) return;

        previousFocusRef.current = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusTimer = window.setTimeout(() => {
            const container = dialogRef.current;
            if (!container) return;
            const focusables = Array.from(
                container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
            );
            const firstPreferred =
                focusables.find((el) => el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") ||
                focusables[0] ||
                container;
            firstPreferred.focus();
        }, 0);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose();
                return;
            }

            if (e.key === "Tab" && dialogRef.current) {
                const focusables = Array.from(
                    dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
                );
                if (focusables.length === 0) return;

                const first = focusables[0];
                const last = focusables[focusables.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
                        e.preventDefault();
                        last.focus();
                    }
                } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
            previousFocusRef.current?.focus();
        };
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <m.div
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/60"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={titleId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: "easeOut" }}
                >
                    <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

                    <m.div
                        ref={dialogRef}
                        tabIndex={-1}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
                        transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.2,
                            ease: [0.16, 1, 0.3, 1],
                        }}
                        className="relative w-full max-w-lg rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden z-10 max-h-[90vh] flex flex-col focus:outline-none"
                    >
                        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 border-b border-zinc-200 dark:border-zinc-800">
                            <div className="flex items-center gap-2.5 min-w-0">
                                {headerIcon}
                                <div className="min-w-0">
                                    <h2
                                        id={titleId}
                                        className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate"
                                    >
                                        {title}
                                    </h2>
                                    {subtitle && (
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                                            {subtitle}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                                aria-label="Tutup dialog"
                            >
                                <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                        </div>

                        {children}
                    </m.div>
                </m.div>
            )}
        </AnimatePresence>
    );
}

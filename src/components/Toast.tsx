"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AnimatePresence, m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { Check, AlertTriangle, X, Info } from "lucide-react";

interface Toast {
    id: string;
    message: string;
    type?: "default" | "success" | "warning" | "error";
}

interface ToastContextType {
    showToast: (message: string, type?: "default" | "success" | "warning" | "error") => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const prefersReducedMotion = useSafeReducedMotion();
    const [toasts, setToasts] = useState<Toast[]>([]);

    const showToast = useCallback(
        (message: string, type: "default" | "success" | "warning" | "error" = "default") => {
            const id = Math.random().toString(36).substring(2, 9);
            setToasts((prev) => [...prev, { id, message, type }]);

            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, 3000);
        },
        []
    );

    const removeToast = (id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="true"
                className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
            >
                <AnimatePresence mode="popLayout" initial={false}>
                {toasts.map((toast) => (
                    <m.div
                        key={toast.id}
                        layout={!prefersReducedMotion}
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                        role="status"
                        className={`pointer-events-auto flex items-center justify-between gap-2 pl-3.5 pr-1.5 py-1.5 rounded-xl shadow-lg border text-xs font-medium ${toast.type === "success"
                            ? "bg-emerald-950 text-emerald-50 border-emerald-800"
                            : toast.type === "warning"
                                ? "bg-amber-950 text-amber-50 border-amber-800"
                                : toast.type === "error"
                                    ? "bg-rose-950 text-rose-50 border-rose-800"
                                    : "bg-zinc-900 text-zinc-50 border-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-300"
                            }`}
                    >
                        <div className="flex items-center gap-2 py-1.5">
                            {toast.type === "success" && (
                                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                            )}
                            {toast.type === "warning" && (
                                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                            )}
                            {toast.type === "error" && (
                                <X className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                            )}
                            {toast.type === "default" && (
                                <Info className="w-4 h-4 text-zinc-400 dark:text-zinc-600 shrink-0" aria-hidden="true" />
                            )}
                            <span>{toast.message}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => removeToast(toast.id)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg opacity-80 hover:opacity-100 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white dark:focus-visible:outline-zinc-900"
                            aria-label="Tutup notifikasi"
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </m.div>
                ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return context;
}

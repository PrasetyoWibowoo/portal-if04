"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

/**
 * Tombol cepat kembali ke atas halaman saat konten di-scroll melewati 360px.
 */
export function ScrollToTopButton() {
    const prefersReducedMotion = useSafeReducedMotion();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let lastState = window.scrollY > 360;
        const syncInitial = window.setTimeout(() => setVisible(lastState), 0);

        const onScroll = () => {
            const next = window.scrollY > 360;
            if (next !== lastState) {
                lastState = next;
                setVisible(next);
            }
        };

        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            window.clearTimeout(syncInitial);
            window.removeEventListener("scroll", onScroll);
        };
    }, []);

    const handleScrollTop = () => {
        window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? "auto" : "smooth",
        });
    };

    return (
        <AnimatePresence>
            {visible && (
                <m.button
                    type="button"
                    onClick={handleScrollTop}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="fixed bottom-4 left-4 z-40 min-w-[44px] min-h-[44px] px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 shadow-sm inline-flex items-center gap-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                    aria-label="Kembali ke atas halaman"
                    title="Kembali ke atas"
                >
                    <ArrowUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <span className="hidden sm:inline">Ke Atas</span>
                </m.button>
            )}
        </AnimatePresence>
    );
}

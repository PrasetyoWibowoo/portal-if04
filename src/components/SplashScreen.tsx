"use client";

import React, { useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

const SPLASH_SEEN_KEY = "if04_splash_seen_v1";

// External store untuk status splash screen (SSR-safe & bebas hydration mismatch)
const listeners = new Set<() => void>();

function subscribeSplash(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
        if (e.key === SPLASH_SEEN_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
}

function getSplashSnapshot(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return !window.sessionStorage.getItem(SPLASH_SEEN_KEY);
    } catch {
        return false;
    }
}

function getServerSplashSnapshot(): boolean {
    return false;
}

/**
 * Mengetahui apakah splash screen sedang tampil agar dialog lain menunggu splash selesai.
 */
export function useIsSplashActive(): boolean {
    const pathname = usePathname() || "/";
    const shouldShowRaw = useSyncExternalStore(
        subscribeSplash,
        getSplashSnapshot,
        getServerSplashSnapshot
    );
    return shouldShowRaw && !pathname.startsWith("/admin");
}

function markSplashSeen() {
    if (typeof window !== "undefined") {
        try {
            window.sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
        } catch {
            // Abaikan jika sessionStorage dibatasi browser privat/WebView
        }
    }
    listeners.forEach((listener) => listener());
}

/**
 * Data kurva Bezier yang ditracing presisi dari public/logo.jpg (koordinat 600x600).
 * Urutan guratan mengikuti cara menulis alami dari kiri ke kanan:
 * 1. "I" (atas ke bawah)
 * 2. "F" batang vertikal (atas ke bawah)
 * 3. "F" garis atas (kiri ke kanan)
 * 4. "F" garis tengah (kiri ke kanan)
 * 5. "4" kaki kiri + sudut lengkung + garis mendatar (satu tarikan menyambung)
 * 6. "4" batang kanan (atas ke bawah)
 */
interface LogoStroke {
    id: string;
    d: string;
    maskWidth: number;
    drawMs: number;
    gapBeforeMs: number;
}

const LOGO_STROKES: LogoStroke[] = [
    {
        id: "I",
        d: "M 121.0 176.5 C 121.6 182.9, 123.2 200.2, 124.5 215.0 C 125.8 229.8, 128.0 248.3, 129.0 265.0 C 130.0 281.7, 129.7 298.3, 130.5 315.0 C 131.3 331.7, 132.8 348.3, 134.0 365.0 C 135.2 381.7, 136.8 400.0, 138.0 415.0 C 139.2 430.0, 140.7 444.3, 141.5 455.0 C 142.3 465.7, 142.8 475.0, 143.0 479.0",
        maskWidth: 28,
        drawMs: 620,
        gapBeforeMs: 120,
    },
    {
        id: "Fv",
        d: "M 181.5 173.5 C 182.1 178.5, 183.8 193.5, 185.5 205.0 C 187.2 216.5, 189.8 231.7, 192.0 245.0 C 194.2 258.3, 196.7 271.7, 198.5 285.0 C 200.3 298.3, 201.8 310.0, 203.0 325.0 C 204.2 340.0, 204.2 360.8, 206.0 375.0 C 207.8 389.2, 211.0 397.7, 213.5 410.0 C 216.0 422.3, 219.8 442.5, 221.0 449.0",
        maskWidth: 21,
        drawMs: 580,
        gapBeforeMs: 80,
    },
    {
        id: "Ft",
        d: "M 179.0 174.0 C 184.5 173.8, 199.3 173.2, 210.0 173.0 C 220.7 172.8, 233.1 172.9, 245.0 172.5 C 256.9 172.1, 275.4 170.8, 282.0 170.5",
        maskWidth: 28,
        drawMs: 360,
        gapBeforeMs: 60,
    },
    {
        id: "Fm",
        d: "M 183.5 285.0 C 189.0 285.0, 204.9 284.9, 215.0 285.0 C 225.1 285.1, 235.6 285.7, 245.0 285.5 C 254.4 285.3, 267.1 284.2, 272.0 284.0",
        maskWidth: 28,
        drawMs: 340,
        gapBeforeMs: 55,
    },
    {
        id: "4L",
        d: "M 353.0 166.5 C 353.8 172.9, 356.2 191.1, 358.0 205.0 C 359.8 218.9, 362.3 235.0, 364.0 250.0 C 365.7 265.0, 367.7 283.4, 368.0 295.0 C 368.3 306.6, 363.7 315.0, 366.0 319.5 C 368.3 324.0, 373.8 321.7, 382.0 322.0 C 390.2 322.3, 403.7 321.8, 415.0 321.5 C 426.3 321.2, 439.0 321.2, 450.0 320.5 C 458.5 320.0, 467.0 318.8, 471.0 318.3",
        maskWidth: 22,
        drawMs: 760,
        gapBeforeMs: 110,
    },
    {
        id: "4R",
        d: "M 469.0 153.5 C 470.2 160.4, 474.0 179.8, 476.0 195.0 C 478.0 210.2, 480.0 229.2, 481.0 245.0 C 482.0 260.8, 482.3 271.7, 482.0 290.0 C 481.7 308.3, 480.3 335.8, 479.0 355.0 C 477.7 374.2, 474.8 390.8, 474.0 405.0 C 473.2 419.2, 474.0 434.6, 474.0 440.5",
        maskWidth: 28,
        drawMs: 600,
        gapBeforeMs: 60,
    },
];

const SETTLE_REVEAL_MS = 240;
const HOLD_LOGO_MS = 620;

function easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Splash screen dengan animasi menulis halus mengikuti lintasan presisi
 * logo asli IF-04 hingga tampil utuh sebelum masuk ke halaman utama.
 */
export function SplashScreen() {
    const pathname = usePathname() || "/";
    const prefersReducedMotion = useSafeReducedMotion();
    const shouldShowRaw = useSyncExternalStore(
        subscribeSplash,
        getSplashSnapshot,
        getServerSplashSnapshot
    );

    const isAdminRoute = pathname.startsWith("/admin");
    const show = shouldShowRaw && !isAdminRoute;

    const handleDismiss = useCallback(() => {
        markSplashSeen();
    }, []);

    return (
        <AnimatePresence>
            {show && (
                <SplashOverlay
                    prefersReducedMotion={Boolean(prefersReducedMotion)}
                    onDismiss={handleDismiss}
                />
            )}
        </AnimatePresence>
    );
}

interface SplashOverlayProps {
    prefersReducedMotion: boolean;
    onDismiss: () => void;
}

function SplashOverlay({ prefersReducedMotion, onDismiss }: SplashOverlayProps) {
    const maskPathRefs = useRef<(SVGPathElement | null)[]>([]);
    const fullRevealRef = useRef<SVGRectElement | null>(null);

    useEffect(() => {
        if (prefersReducedMotion) {
            const timer = window.setTimeout(onDismiss, 650);
            return () => window.clearTimeout(timer);
        }

        let rafId = 0;
        let holdTimer = 0;
        let safetyTimer = 0;
        let cancelled = false;

        safetyTimer = window.setTimeout(onDismiss, 5000);

        const runTimeline = () => {
            if (cancelled) return;
            const pathEls = maskPathRefs.current;
            if (pathEls.length < LOGO_STROKES.length || pathEls.some((p) => !p)) {
                holdTimer = window.setTimeout(onDismiss, 400);
                return;
            }

            const lengths = pathEls.map((p) => (p ? p.getTotalLength() : 0));

            pathEls.forEach((p, idx) => {
                if (!p) return;
                p.style.strokeDasharray = `${lengths[idx]}`;
                p.style.strokeDashoffset = `${lengths[idx]}`;
                p.style.opacity = "0";
            });
            if (fullRevealRef.current) {
                fullRevealRef.current.style.opacity = "0";
            }

            let cursor = 0;
            const timings = LOGO_STROKES.map((stroke) => {
                const start = cursor + stroke.gapBeforeMs;
                const end = start + stroke.drawMs;
                cursor = end;
                return { start, end };
            });

            const settleStart = cursor;
            const totalAnimMs = settleStart + SETTLE_REVEAL_MS;
            const startTime = performance.now();

            const tick = (now: number) => {
                if (cancelled) return;
                const elapsed = now - startTime;

                for (let i = 0; i < timings.length; i++) {
                    const pEl = pathEls[i];
                    if (!pEl) continue;
                    const { start, end } = timings[i];

                    if (elapsed >= end) {
                        pEl.style.opacity = "1";
                        pEl.style.strokeDashoffset = "0";
                    } else if (elapsed > start) {
                        const rawU = Math.min(1, Math.max(0, (elapsed - start) / (end - start)));
                        const easedU = easeInOutCubic(rawU);
                        const len = lengths[i];
                        // Fade-in lembut di awal goresan agar ujung tidak muncul tiba-tiba
                        pEl.style.opacity = `${Math.min(1, rawU * 6).toFixed(3)}`;
                        pEl.style.strokeDashoffset = `${(len * (1 - easedU)).toFixed(2)}`;
                    }
                }

                if (elapsed >= settleStart && fullRevealRef.current) {
                    const settleT = Math.min(1, (elapsed - settleStart) / SETTLE_REVEAL_MS);
                    fullRevealRef.current.style.opacity = `${settleT.toFixed(3)}`;
                }

                if (elapsed < totalAnimMs) {
                    rafId = window.requestAnimationFrame(tick);
                } else {
                    pathEls.forEach((p) => {
                        if (!p) return;
                        p.style.opacity = "1";
                        p.style.strokeDashoffset = "0";
                    });
                    if (fullRevealRef.current) {
                        fullRevealRef.current.style.opacity = "1";
                    }
                    holdTimer = window.setTimeout(onDismiss, HOLD_LOGO_MS);
                }
            };

            rafId = window.requestAnimationFrame(tick);
        };

        const preload = new window.Image();
        preload.src = "/logo-cutout.png";

        let fallbackTimer = 0;
        let started = false;
        const startOnce = () => {
            if (started || cancelled) return;
            started = true;
            window.clearTimeout(fallbackTimer);
            runTimeline();
        };

        if (preload.complete) {
            rafId = window.requestAnimationFrame(startOnce);
        } else {
            preload.onload = startOnce;
            preload.onerror = startOnce;
            fallbackTimer = window.setTimeout(startOnce, 180);
        }

        return () => {
            cancelled = true;
            window.cancelAnimationFrame(rafId);
            window.clearTimeout(holdTimer);
            window.clearTimeout(fallbackTimer);
            window.clearTimeout(safetyTimer);
        };
    }, [prefersReducedMotion, onDismiss]);

    return (
        <m.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-white dark:bg-[#09090b] select-none"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={onDismiss}
            onKeyDown={(e) => {
                if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onDismiss();
                }
            }}
            role="button"
            tabIndex={0}
            aria-label="Lewati animasi pembuka"
        >
            <div className="flex flex-col items-center gap-4 px-6">
                {prefersReducedMotion ? (
                    <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/logo-cutout.png"
                            alt="Logo Kelas IF-04"
                            width={600}
                            height={600}
                            className="w-full h-full object-contain"
                        />
                    </div>
                ) : (
                    <m.div
                        className="relative w-56 h-56 sm:w-64 sm:h-64"
                        initial={{ scale: 0.96, opacity: 0.9 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <svg
                            viewBox="0 0 600 600"
                            className="w-full h-full"
                            aria-label="Animasi menggambar Logo Kelas IF-04"
                        >
                            <defs>
                                <mask id="if04-logo-draw-mask" maskUnits="userSpaceOnUse">
                                    <rect x="0" y="0" width="600" height="600" fill="black" />
                                    {LOGO_STROKES.map((stroke, idx) => (
                                        <path
                                            key={stroke.id}
                                            ref={(el) => {
                                                maskPathRefs.current[idx] = el;
                                            }}
                                            d={stroke.d}
                                            fill="none"
                                            stroke="white"
                                            strokeWidth={stroke.maskWidth}
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            style={{ opacity: 0 }}
                                        />
                                    ))}
                                    {/* Mengunci 100% piksel logo asli setelah seluruh guratan selesai */}
                                    <rect
                                        ref={fullRevealRef}
                                        x="0"
                                        y="0"
                                        width="600"
                                        height="600"
                                        fill="white"
                                        style={{ opacity: 0 }}
                                    />
                                </mask>
                            </defs>

                            {/* Gambar logo asli IF-04 yang tersingkap mengikuti lintasan tulisan */}
                            <image
                                href="/logo-cutout.png"
                                x="0"
                                y="0"
                                width="600"
                                height="600"
                                mask="url(#if04-logo-draw-mask)"
                                preserveAspectRatio="xMidYMid meet"
                            />
                        </svg>
                    </m.div>
                )}

                <m.div
                    className="flex flex-col items-center gap-1.5 text-center"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        delay: prefersReducedMotion ? 0 : 0.4,
                        duration: prefersReducedMotion ? 0.01 : 0.6,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                >
                    <p className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                        Portal Kelas IF-04
                    </p>
                    <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        Ketuk untuk lewati
                    </span>
                </m.div>
            </div>
        </m.div>
    );
}

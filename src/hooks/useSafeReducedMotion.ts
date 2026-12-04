"use client";

import { useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void): () => void {
    if (typeof window === "undefined" || !window.matchMedia) {
        return () => {};
    }
    const mq = window.matchMedia(REDUCED_MOTION_QUERY);
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
    if (typeof window === "undefined" || !window.matchMedia) {
        return false;
    }
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerReducedMotionSnapshot(): boolean {
    return false;
}

/**
 * Hydration-safe prefers-reduced-motion hook using useSyncExternalStore.
 * Always matches SSR (`false`) during hydration to prevent React error #418,
 * then updates cleanly post-hydration if the user prefers reduced motion.
 */
export function useSafeReducedMotion(): boolean {
    return useSyncExternalStore(
        subscribeReducedMotion,
        getReducedMotionSnapshot,
        getServerReducedMotionSnapshot
    );
}

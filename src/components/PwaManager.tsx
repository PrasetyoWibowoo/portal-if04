"use client";

import { useEffect, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaInstallState {
    canPromptInstall: boolean;
    isStandalone: boolean;
}

const listeners = new Set<() => void>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let cachedStandalone = false;
let cachedSnapshot: PwaInstallState = {
    canPromptInstall: false,
    isStandalone: false,
};
const SERVER_SNAPSHOT: PwaInstallState = {
    canPromptInstall: false,
    isStandalone: false,
};

function computeStandalone(): boolean {
    if (typeof window === "undefined") return false;
    const matchStandalone =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(display-mode: standalone)").matches;
    const navStandalone = Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
    );
    return matchStandalone || navStandalone;
}

function updateSnapshot() {
    const nextStandalone = computeStandalone();
    const nextCanPrompt = Boolean(deferredPrompt);
    if (
        cachedSnapshot.canPromptInstall !== nextCanPrompt ||
        cachedSnapshot.isStandalone !== nextStandalone
    ) {
        cachedSnapshot = {
            canPromptInstall: nextCanPrompt,
            isStandalone: nextStandalone,
        };
    }
    cachedStandalone = nextStandalone;
    listeners.forEach((cb) => cb());
}

function subscribePwa(callback: () => void): () => void {
    listeners.add(callback);
    return () => {
        listeners.delete(callback);
    };
}

function getPwaSnapshot(): PwaInstallState {
    return cachedSnapshot;
}

function getServerPwaSnapshot(): PwaInstallState {
    return SERVER_SNAPSHOT;
}

export async function triggerPwaInstallPrompt(): Promise<"accepted" | "dismissed" | "unavailable"> {
    if (!deferredPrompt) return "unavailable";
    try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        updateSnapshot();
        return choice.outcome;
    } catch {
        return "unavailable";
    }
}

export function usePwaInstall(): PwaInstallState {
    return useSyncExternalStore(subscribePwa, getPwaSnapshot, getServerPwaSnapshot);
}

/**
 * Mendaftarkan Service Worker PWA dan mendengarkan event installasi browser.
 */
export function PwaManager() {
    useEffect(() => {
        if (typeof window === "undefined") return;

        cachedStandalone = computeStandalone();
        updateSnapshot();

        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
                console.warn("Gagal mendaftarkan service worker PWA:", err);
            });
        }

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            deferredPrompt = e as BeforeInstallPromptEvent;
            updateSnapshot();
        };

        const handleAppInstalled = () => {
            deferredPrompt = null;
            updateSnapshot();
        };

        const mediaQuery =
            typeof window.matchMedia === "function"
                ? window.matchMedia("(display-mode: standalone)")
                : null;
        const handleDisplayModeChange = () => {
            if (computeStandalone() !== cachedStandalone) {
                updateSnapshot();
            }
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
        mediaQuery?.addEventListener("change", handleDisplayModeChange);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
            mediaQuery?.removeEventListener("change", handleDisplayModeChange);
        };
    }, []);

    return null;
}

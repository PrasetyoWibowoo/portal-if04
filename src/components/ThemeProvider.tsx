"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
    theme: Theme;
    resolvedTheme: "light" | "dark";
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = "jadwal-kelas-theme";
const THEME_EVENT = "jadwal-kelas-theme-change";

function getStoredThemeSnapshot(): Theme {
    if (typeof window === "undefined") return "light";
    try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
        if (saved === "light" || saved === "dark" || saved === "system") {
            return saved;
        }
    } catch {
        // Abaikan jika localStorage tidak tersedia
    }
    return "light";
}

function subscribeTheme(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === THEME_STORAGE_KEY) {
            callback();
        }
    };
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_EVENT, callback);
    mediaQuery.addEventListener("change", callback);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(THEME_EVENT, callback);
        mediaQuery.removeEventListener("change", callback);
    };
}

function resolveThemeValue(theme: Theme): "light" | "dark" {
    if (typeof window === "undefined") return "light";
    if (theme === "dark") return "dark";
    if (theme === "system") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useSyncExternalStore(
        subscribeTheme,
        getStoredThemeSnapshot,
        () => "light" as Theme
    );

    const resolvedTheme = useSyncExternalStore(
        subscribeTheme,
        () => resolveThemeValue(getStoredThemeSnapshot()),
        () => "light" as const
    );

    useEffect(() => {
        const root = document.documentElement;
        if (resolvedTheme === "dark") {
            root.classList.add("dark");
        } else {
            root.classList.remove("dark");
        }
    }, [resolvedTheme]);

    const setTheme = (newTheme: Theme) => {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, newTheme);
            window.dispatchEvent(new Event(THEME_EVENT));
        } catch {
            // Abaikan
        }
    };

    return (
        <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme harus digunakan di dalam ThemeProvider");
    }
    return context;
}

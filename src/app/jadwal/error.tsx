"use client";

import { useEffect } from "react";
import { RouteErrorState } from "@/components/RouteErrorState";

export default function JadwalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Error halaman jadwal:", error);
    }, [error]);

    return (
        <main
            id="main-content"
            className="min-h-screen flex items-center justify-center p-4 bg-[#fafafa] dark:bg-[#09090b]"
        >
            <div className="w-full max-w-md">
                <RouteErrorState
                    title="Halaman jadwal tidak dapat dimuat"
                    message="Koneksi ke database atau server sedang bermasalah. Coba muat ulang halaman."
                    onRetry={reset}
                />
            </div>
        </main>
    );
}

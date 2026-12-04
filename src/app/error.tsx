"use client";

import { useEffect } from "react";
import { RouteErrorState } from "@/components/RouteErrorState";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Error halaman utama:", error);
    }, [error]);

    return (
        <main id="main-content" className="min-h-screen flex items-center justify-center p-4 bg-[#fafafa] dark:bg-[#09090b]">
            <div className="w-full max-w-md">
                <RouteErrorState
                    title="Portal tidak dapat dimuat"
                    message="Koneksi ke database atau server sedang bermasalah. Coba muat ulang halaman."
                    onRetry={reset}
                />
            </div>
        </main>
    );
}

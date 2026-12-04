"use client";

import { useEffect } from "react";
import { RouteErrorState } from "@/components/RouteErrorState";

export default function AdminError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Error panel admin:", error);
    }, [error]);

    return (
        <main id="main-content" className="min-h-screen flex items-center justify-center p-4 bg-[#fafafa] dark:bg-[#09090b]">
            <div className="w-full max-w-md">
                <RouteErrorState
                    title="Panel admin gagal dimuat"
                    message="Terjadi kesalahan saat mengambil data admin. Coba muat ulang atau kembali ke beranda."
                    onRetry={reset}
                    showHomeLink={true}
                />
            </div>
        </main>
    );
}

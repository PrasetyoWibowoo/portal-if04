import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { LMS_SUBMISSION_URL } from "@/lib/schedule-utils";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { InstallPortalTrigger } from "@/components/InstallPortalTrigger";

/**
 * Footer ringkas bersama untuk halaman publik Portal Kelas IF-04.
 */
export function PortalFooter() {
    return (
        <>
            <ScrollToTopButton />
            <footer className="w-full border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                    <span>Portal Kelas IF-04 · Semester Ganjil (Mahasiswa Baru)</span>

                    <nav aria-label="Tautan cepat footer" className="flex flex-wrap items-center justify-center gap-1">
                        <Link
                            href="/"
                            className="min-h-[44px] px-2.5 inline-flex items-center font-medium hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors rounded-lg"
                        >
                            Beranda
                        </Link>
                        <Link
                            href="/jadwal"
                            className="min-h-[44px] px-2.5 inline-flex items-center font-medium hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors rounded-lg"
                        >
                            Jadwal
                        </Link>
                        <Link
                            href="/tugas"
                            className="min-h-[44px] px-2.5 inline-flex items-center font-medium hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors rounded-lg"
                        >
                            Tugas
                        </Link>
                        <InstallPortalTrigger />
                        <a
                            href={LMS_SUBMISSION_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-2.5 inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300 hover:underline rounded-lg"
                        >
                            <span>LMS Telkom</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                        <Link
                            href="/admin"
                            className="min-h-[44px] px-2.5 inline-flex items-center font-medium hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors rounded-lg"
                        >
                            Admin
                        </Link>
                    </nav>
                </div>
            </footer>
        </>
    );
}

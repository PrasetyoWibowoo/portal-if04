"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { m, useScroll, useSpring } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { ThemeToggle } from "./ThemeToggle";
import { NewTaskNotification } from "./NewTaskNotification";
import {
    Shield,
    ExternalLink,
    LogOut,
    Calendar,
    CheckSquare,
    Home,
} from "lucide-react";
import type { Schedule, Task } from "@prisma/client";

interface NavbarProps {
    isAdmin?: boolean;
    onLogout?: () => void;
    tasks?: Task[];
    schedules?: Schedule[];
}

export function Navbar({
    isAdmin = false,
    onLogout,
    tasks = [],
    schedules = [],
}: NavbarProps) {
    const pathname = usePathname() || "/";
    const prefersReducedMotion = useSafeReducedMotion();
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 220,
        damping: 30,
        restDelta: 0.001,
    });
    const activeTasksCount = tasks.filter((t) => !t.isCompleted).length;

    const navItems = [
        {
            href: "/",
            label: "Beranda",
            icon: Home,
            isActive: pathname === "/",
        },
        {
            href: "/jadwal",
            label: "Jadwal",
            icon: Calendar,
            isActive: pathname === "/jadwal" || pathname.startsWith("/jadwal/"),
        },
        {
            href: "/tugas",
            label: "Tugas",
            icon: CheckSquare,
            isActive: pathname === "/tugas" || pathname.startsWith("/tugas/"),
            badge: activeTasksCount > 0 ? activeTasksCount : undefined,
        },
    ];

    return (
        <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm transition-colors">
            <m.div
                className="motion-reduce:hidden absolute bottom-0 left-0 right-0 h-[2px] bg-emerald-600 dark:bg-emerald-400 origin-left pointer-events-none"
                style={{ scaleX }}
                aria-hidden="true"
            />
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
                <div className="flex items-center gap-5 min-w-0">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 min-h-[44px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 shrink-0"
                    >
                        <div className="relative w-9 h-9 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 shrink-0">
                            <Image
                                src="/logo.jpg"
                                alt="Logo Kelas IF-04"
                                fill
                                sizes="36px"
                                className="object-cover"
                                priority
                            />
                        </div>

                        <div className="flex flex-col leading-tight">
                            <span className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                                Portal IF-04
                            </span>
                            <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                                Semester Ganjil · Maba
                            </span>
                        </div>
                    </Link>

                    {!isAdmin && (
                        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1 text-xs">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        aria-current={item.isActive ? "page" : undefined}
                                        className={`relative min-h-[44px] px-3 rounded-lg transition-colors inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${item.isActive
                                            ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100/70 dark:hover:bg-zinc-900 font-medium"
                                            }`}
                                    >
                                        {item.isActive && (
                                            <m.span
                                                layoutId={prefersReducedMotion ? undefined : "navbar-desktop-pill"}
                                                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                                className="absolute inset-0 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <Icon
                                            className={`relative z-10 w-3.5 h-3.5 ${item.isActive
                                                ? "text-emerald-700 dark:text-emerald-400"
                                                : ""
                                                }`}
                                            aria-hidden="true"
                                        />
                                        <span className="relative z-10">{item.label}</span>
                                        {item.badge !== undefined && (
                                            <span
                                                className={`relative z-10 px-1.5 py-0.5 rounded font-mono text-[11px] tabular-nums leading-none ${item.isActive
                                                    ? "bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950"
                                                    : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                                                    }`}
                                            >
                                                {item.badge}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {!isAdmin && <NewTaskNotification tasks={tasks} schedules={schedules} />}

                    {isAdmin ? (
                        <div className="flex items-center gap-2">
                            <Link
                                href="/"
                                className="min-h-[44px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors"
                                title="Buka portal publik"
                            >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="hidden sm:inline">Portal Publik</span>
                            </Link>
                            {onLogout && (
                                <button
                                    type="button"
                                    onClick={onLogout}
                                    className="min-h-[44px] px-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 inline-flex items-center gap-1.5 transition-colors"
                                    title="Keluar dari sesi admin"
                                >
                                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Keluar</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        <Link
                            href="/admin"
                            className="min-h-[44px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                            title="Panel Pengelola Admin IF-04"
                        >
                            <Shield className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                            <span className="hidden sm:inline">Admin</span>
                        </Link>
                    )}

                    <ThemeToggle />
                </div>
            </div>

            {!isAdmin && (
                <nav
                    aria-label="Navigasi seluler"
                    className="md:hidden border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/90 dark:bg-zinc-950/90"
                >
                    <div className="max-w-6xl mx-auto px-2 grid grid-cols-3 gap-1 py-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={`mobile-${item.href}`}
                                    href={item.href}
                                    aria-current={item.isActive ? "page" : undefined}
                                    className={`relative min-h-[44px] px-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${item.isActive
                                        ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                                        }`}
                                >
                                    {item.isActive && (
                                        <m.span
                                            layoutId={prefersReducedMotion ? undefined : "navbar-mobile-pill"}
                                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                            className="absolute inset-0 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <Icon
                                        className={`relative z-10 w-3.5 h-3.5 shrink-0 ${item.isActive
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : ""
                                            }`}
                                        aria-hidden="true"
                                    />
                                    <span className="relative z-10">{item.label}</span>
                                    {item.badge !== undefined && (
                                        <span
                                            className={`relative z-10 px-1.5 py-0.5 rounded font-mono text-[11px] tabular-nums leading-none ${item.isActive
                                                ? "bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950"
                                                : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                                                }`}
                                        >
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </nav>
            )}
        </header>
    );
}

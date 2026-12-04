"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAdmin } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AdminLoginForm() {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password) {
            setError("Masukkan kata sandi admin.");
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const res = await loginAdmin(password);
            if (res.success) {
                router.push("/admin");
                router.refresh();
            } else {
                setError(res.error || "Kata sandi salah. Silakan coba lagi.");
            }
        } catch {
            setError("Terjadi kesalahan jaringan. Coba lagi.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col justify-between bg-[#fafafa] dark:bg-[#09090b]">
            <header className="w-full max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2.5 min-h-[44px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                >
                    <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
                        <Image
                            src="/logo.jpg"
                            alt="Logo Kelas IF-04"
                            fill
                            sizes="32px"
                            className="object-cover"
                        />
                    </div>
                    <span className="font-bold text-xs text-zinc-950 dark:text-zinc-50 tracking-tight">
                        Portal IF-04
                    </span>
                </Link>

                <ThemeToggle />
            </header>

            <main id="main-content" className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
                <div className="w-full max-w-sm space-y-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Kembali ke Portal Jadwal</span>
                    </Link>

                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7">
                        <div className="text-center mb-5">
                            <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800 mx-auto mb-3">
                                <Image
                                    src="/logo.jpg"
                                    alt="Logo Resmi Kelas IF-04"
                                    fill
                                    sizes="48px"
                                    className="object-cover"
                                />
                            </div>
                            <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                                Masuk Pengelola Kelas
                            </h1>
                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                Masukkan kata sandi pengurus kelas untuk mengelola jadwal dan tugas IF-04.
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="admin-password"
                                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                                >
                                    Kata Sandi Admin
                                </label>
                                <div className="relative">
                                    <input
                                        id="admin-password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Masukkan kata sandi..."
                                        required
                                        autoFocus
                                        className="w-full h-11 px-3.5 pr-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 transition-colors placeholder:text-zinc-600 dark:placeholder:text-zinc-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg"
                                        aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="w-4 h-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-11 px-4 rounded-lg text-xs font-semibold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                        <span>Memverifikasi...</span>
                                    </>
                                ) : (
                                    <span>Masuk Dashboard Admin</span>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </main>

            <footer className="w-full py-4 text-center text-xs text-zinc-600 dark:text-zinc-400">
                Portal IF-04 · Semester Ganjil · Akses Pengurus Kelas
            </footer>
        </div>
    );
}

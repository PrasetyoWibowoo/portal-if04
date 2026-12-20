"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    Check,
    Copy,
    Download,
    ExternalLink,
    Layers,
    Smartphone,
} from "lucide-react";
import { ModalShell } from "@/components/ModalShell";
import { triggerPwaInstallPrompt, usePwaInstall } from "@/components/PwaManager";
import { useToast } from "@/components/Toast";
import { copyToClipboard } from "@/lib/schedule-utils";

interface InstallAppModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function InstallAppModal({ isOpen, onClose }: InstallAppModalProps) {
    const { showToast } = useToast();
    const { canPromptInstall, isStandalone } = usePwaInstall();
    const [activeTab, setActiveTab] = useState<"app" | "widget">("app");
    const [copiedScript, setCopiedScript] = useState<"jadwal" | "tugas" | null>(null);
    const [isInstalling, setIsInstalling] = useState(false);
    const copyTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const handleDirectInstall = async () => {
        setIsInstalling(true);
        try {
            const outcome = await triggerPwaInstallPrompt();
            if (outcome === "accepted") {
                showToast("Portal IF-04 berhasil ditambahkan sebagai aplikasi.", "success");
                onClose();
            } else if (outcome === "unavailable") {
                showToast("Gunakan panduan browser di bawah untuk memasang aplikasi.", "default");
            }
        } finally {
            setIsInstalling(false);
        }
    };

    const handleCopyScript = async (kind: "jadwal" | "tugas") => {
        const scriptPath =
            kind === "jadwal"
                ? "/widgets/if04-jadwal-widget.js"
                : "/widgets/if04-tugas-widget.js";

        try {
            const res = await fetch(`${scriptPath}?v=${Date.now()}`, {
                cache: "no-store",
            });
            if (!res.ok) throw new Error("Gagal mengambil skrip");
            let code = await res.text();
            const origin = window.location.origin;
            if (origin && origin !== "https://if4.web.id") {
                code = code.replaceAll("https://if4.web.id", origin);
            }
            const ok = await copyToClipboard(code);
            if (ok) {
                setCopiedScript(kind);
                if (copyTimerRef.current !== null) {
                    window.clearTimeout(copyTimerRef.current);
                }
                copyTimerRef.current = window.setTimeout(() => setCopiedScript(null), 2500);
                showToast(
                    kind === "jadwal"
                        ? "Skrip Widget Jadwal & Ruang terbaru berhasil disalin."
                        : "Skrip Widget Daftar Tugas terbaru berhasil disalin.",
                    "success"
                );
            } else {
                showToast("Gagal menyalin ke clipboard.", "error");
            }
        } catch {
            showToast("Gagal memuat file skrip widget.", "error");
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titleId="install-app-modal-title"
            title="Pasang Aplikasi & Widget"
            subtitle="Akses cepat dari Windows, MacBook, Android, dan iOS"
            headerIcon={
                <div className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                </div>
            }
        >
            <div className="px-4 sm:px-5 pt-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
                <div
                    className="grid grid-cols-2 gap-1 p-1 mb-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900"
                    role="tablist"
                    aria-label="Pilih jenis pemasangan"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "app"}
                        onClick={() => setActiveTab("app")}
                        className={`min-h-[44px] px-3 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${
                            activeTab === "app"
                                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-semibold border border-zinc-200/80 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                        }`}
                    >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Layar Utama (4 OS)</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "widget"}
                        onClick={() => setActiveTab("widget")}
                        className={`min-h-[44px] px-3 rounded-md text-xs transition-colors inline-flex items-center justify-center gap-1.5 ${
                            activeTab === "widget"
                                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-semibold border border-zinc-200/80 dark:border-zinc-700"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                        }`}
                    >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Widget iOS & Android</span>
                    </button>
                </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {activeTab === "app" ? (
                    <div className="space-y-4">
                        {isStandalone ? (
                            <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                Portal IF-04 saat ini sudah berjalan dalam mode aplikasi.
                            </div>
                        ) : canPromptInstall ? (
                            <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 space-y-2.5">
                                <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
                                    Browser perangkat Anda mendukung pemasangan langsung 1 klik.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleDirectInstall}
                                    disabled={isInstalling}
                                    className="w-full min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <Download className="w-4 h-4" aria-hidden="true" />
                                    <span>
                                        {isInstalling ? "Memasang..." : "Pasang Aplikasi IF-04 Sekarang"}
                                    </span>
                                </button>
                            </div>
                        ) : null}

                        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-950/40">
                            <div className="p-3 space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    Android (Chrome)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    Ketuk menu titik tiga di pojok kanan atas browser, lalu pilih{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Tambahkan ke layar utama
                                    </strong>{" "}
                                    atau{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Instal aplikasi
                                    </strong>
                                    .
                                </p>
                            </div>

                            <div className="p-3 space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    iPhone / iPad (iOS Safari)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    Buka di Safari, ketuk tombol{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Bagikan (Share)
                                    </strong>{" "}
                                    di bawah layar, lalu pilih{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Tambah ke Layar Utama (Add to Home Screen)
                                    </strong>
                                    .
                                </p>
                            </div>

                            <div className="p-3 space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    Windows (Chrome / Edge)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    Klik ikon{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Instal
                                    </strong>{" "}
                                    di sisi kanan bilah alamat (atau menu titik tiga &gt; Cast, save, and share &gt; Install page as app).
                                </p>
                            </div>

                            <div className="p-3 space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    MacBook (Safari / Chrome)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    Di Safari klik menu{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        File &gt; Add to Dock
                                    </strong>
                                    , atau di Chrome klik ikon Instal di ujung kanan bilah alamat.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-xs text-zinc-600 dark:text-zinc-400">
                            Tersedia 2 widget terpisah:{" "}
                            <strong className="text-zinc-900 dark:text-zinc-100">
                                Jadwal Berlangsung + Ruangan
                            </strong>{" "}
                            dan{" "}
                            <strong className="text-zinc-900 dark:text-zinc-100">
                                Daftar Tugas Aktif
                            </strong>
                            . Keduanya kini bebas simbol rusak, mendukung tautan per baris, cache offline, dan pengingat notifikasi otomatis.
                        </div>

                        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-3.5 space-y-3 bg-white dark:bg-zinc-950/40">
                            <div className="space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    iPhone / iPad (Gratis via Scriptable)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    1. Unduh aplikasi gratis{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Scriptable
                                    </strong>{" "}
                                    di App Store. 2. Salin atau unduh skrip terbaru di bawah, lalu tempel ke script baru (ganti isi skrip lama jika memperbarui). 3. Tambah Widget Scriptable di Home Screen dan pilih skripnya.
                                </p>
                                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                    Notifikasi iOS aktif otomatis saat skrip dijalankan/diperbarui (bisa ditambah Automation di aplikasi Shortcuts Apple agar jalan tiap pagi untuk pengingat 15 menit sebelum kuliah beserta ruangan).
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleCopyScript("jadwal")}
                                    className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-1.5"
                                >
                                    {copiedScript === "jadwal" ? (
                                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    ) : (
                                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    )}
                                    <span>Salin Widget Jadwal</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleCopyScript("tugas")}
                                    className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors inline-flex items-center justify-center gap-1.5"
                                >
                                    {copiedScript === "tugas" ? (
                                        <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    ) : (
                                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    )}
                                    <span>Salin Widget Tugas</span>
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs">
                                <a
                                    href="/widgets/if04-jadwal-widget.js"
                                    download="if04-jadwal-widget.js"
                                    className="min-h-[44px] inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
                                >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Unduh .js Jadwal</span>
                                </a>
                                <a
                                    href="/widgets/if04-tugas-widget.js"
                                    download="if04-tugas-widget.js"
                                    className="min-h-[44px] inline-flex items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-300 hover:underline"
                                >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Unduh .js Tugas</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-3.5 space-y-3 bg-white dark:bg-zinc-950/40">
                            <div className="space-y-1">
                                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                    Android (APK Widget Terpisah + Notifikasi)
                                </h3>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                    Unduh dan pasang file APK pendamping{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Widget IF-04
                                    </strong>
                                    , buka aplikasinya untuk mengaktifkan izin notifikasi dan memasang widget{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Jadwal IF-04
                                    </strong>{" "}
                                    serta{" "}
                                    <strong className="text-zinc-900 dark:text-zinc-200">
                                        Tugas IF-04
                                    </strong>{" "}
                                    (setiap baris tugas, ruangan, tombol refresh, LMS, dan pintasan jadwal/tugas langsung aktif).
                                </p>
                            </div>

                            <a
                                href="https://github.com/PrasetyoWibowoo/portal-if04/releases/download/android-widget-latest/portal-if04-widget.apk"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2"
                            >
                                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Unduh APK Widget Android (.apk)</span>
                            </a>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                <a
                                    href="https://github.com/PrasetyoWibowoo/portal-if04/releases/tag/android-widget-latest"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[44px] inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-300 hover:underline"
                                >
                                    <span>Halaman Rilis GitHub</span>
                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                                <a
                                    href="/api/widget"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[44px] inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
                                >
                                    <span>Data JSON (/api/widget)</span>
                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ModalShell>
    );
}

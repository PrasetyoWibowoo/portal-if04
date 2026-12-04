"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Loader2, LogOut, User } from "lucide-react";
import { ModalShell } from "@/components/ModalShell";
import {
    loginOrRegisterStudent,
    logoutStudent,
    type StudentProfileDTO,
} from "@/app/actions/student";

interface StudentNameModalProps {
    isOpen: boolean;
    currentStudent: StudentProfileDTO | null;
    notice?: string | null;
    onSuccess: (student: StudentProfileDTO, mode: "login" | "register") => void;
    onLoggedOut: () => void;
    onClose: () => void;
}

function StudentNameForm({
    currentStudent,
    notice,
    onSuccess,
    onLoggedOut,
    onClose,
}: Omit<StudentNameModalProps, "isOpen">) {
    const [mode, setMode] = useState<"register" | "login">(
        currentStudent ? "login" : "register"
    );
    const [name, setName] = useState("");
    const [pin, setPin] = useState("");
    const [showPin, setShowPin] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setErrorCode(null);

        const cleanName = name.trim();
        const cleanPin = pin.trim();
        if (cleanName.length < 2) {
            setError("Nama minimal terdiri dari 2 karakter.");
            return;
        }
        if (!/^\d{4,6}$/.test(cleanPin)) {
            setError("PIN harus terdiri dari 4 sampai 6 angka.");
            return;
        }

        setIsLoading(true);
        try {
            const res = await loginOrRegisterStudent({
                mode,
                name: cleanName,
                pin: cleanPin,
            });

            if (res.success && res.student) {
                onSuccess(res.student, mode);
            } else {
                setError(res.error || "Gagal memproses akun.");
                setErrorCode(res.code || null);
            }
        } catch {
            setError("Terjadi gangguan jaringan. Silakan coba lagi.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        setIsLoading(true);
        try {
            await logoutStudent();
            onLoggedOut();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            <p className="text-xs sm:text-sm text-pretty text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {notice ||
                    "Nama dipakai untuk sapaan di beranda, dan PIN (4-6 angka) menjaga progres tugas Anda tetap tersimpan di server lintas perangkat."}
            </p>

            {/* Tab Pilih Mode: Buat Profil vs Masuk */}
            <div
                className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950"
                role="tablist"
                aria-label="Mode Profil Mahasiswa"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "register"}
                    onClick={() => {
                        setMode("register");
                        setError(null);
                        setErrorCode(null);
                    }}
                    className={`min-h-[44px] px-3 rounded-md text-xs transition-colors ${mode === "register"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-semibold border border-zinc-200/80 dark:border-zinc-700"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                        }`}
                >
                    Buat Profil Baru
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    onClick={() => {
                        setMode("login");
                        setError(null);
                        setErrorCode(null);
                    }}
                    className={`min-h-[44px] px-3 rounded-md text-xs transition-colors ${mode === "login"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-semibold border border-zinc-200/80 dark:border-zinc-700"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium"
                        }`}
                >
                    Masuk (Sudah Punya PIN)
                </button>
            </div>

            {error && (
                <div
                    role="alert"
                    className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 space-y-2"
                >
                    <p>{error}</p>
                    {errorCode === "EXISTS" && (
                        <button
                            type="button"
                            onClick={() => {
                                setMode("login");
                                setError(null);
                                setErrorCode(null);
                            }}
                            className="font-semibold underline hover:no-underline"
                        >
                            Beralih ke tab Masuk
                        </button>
                    )}
                    {errorCode === "NOT_FOUND" && (
                        <button
                            type="button"
                            onClick={() => {
                                setMode("register");
                                setError(null);
                                setErrorCode(null);
                            }}
                            className="font-semibold underline hover:no-underline"
                        >
                            Beralih ke tab Buat Profil Baru
                        </button>
                    )}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                    <label
                        htmlFor="student-name-input"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                    >
                        Nama Lengkap / Panggilan *
                    </label>
                    <input
                        id="student-name-input"
                        type="text"
                        required
                        minLength={2}
                        maxLength={40}
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            if (error) setError(null);
                        }}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                </div>

                <div>
                    <label
                        htmlFor="student-pin-input"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                    >
                        PIN (4 sampai 6 angka) *
                    </label>
                    <div className="relative">
                        <input
                            id="student-pin-input"
                            type={showPin ? "text" : "password"}
                            inputMode="numeric"
                            pattern="\d{4,6}"
                            maxLength={6}
                            required
                            value={pin}
                            onChange={(e) => {
                                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                                setPin(digitsOnly);
                                if (error) setError(null);
                            }}
                            placeholder="Contoh: 1234"
                            className="w-full h-11 px-3.5 pr-12 font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPin((prev) => !prev)}
                            className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg"
                            aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                        >
                            {showPin ? (
                                <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                                <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                </div>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        {currentStudent && (
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={isLoading}
                                className="min-h-[44px] px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                            >
                                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Keluar ({currentStudent.displayName})</span>
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                        >
                            {currentStudent ? "Batal" : "Lewati dulu"}
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="min-h-[44px] px-5 py-2 text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 rounded-lg transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    <span>Memproses...</span>
                                </>
                            ) : mode === "register" ? (
                                <span>Buat Profil & Masuk</span>
                            ) : (
                                <span>Masuk</span>
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}

export function StudentNameModal({
    isOpen,
    currentStudent,
    notice,
    onSuccess,
    onLoggedOut,
    onClose,
}: StudentNameModalProps) {
    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titleId="student-name-modal-title"
            title={
                currentStudent
                    ? `Akun Aktif: ${currentStudent.displayName}`
                    : "Selamat Datang di Portal IF-04"
            }
            subtitle="Sapaan beranda & sinkronisasi progres ke server"
            headerIcon={
                <div className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" aria-hidden="true" />
                </div>
            }
        >
            <StudentNameForm
                key={`${currentStudent?.id ?? "guest"}-${String(isOpen)}`}
                currentStudent={currentStudent}
                notice={notice}
                onSuccess={onSuccess}
                onLoggedOut={onLoggedOut}
                onClose={onClose}
            />
        </ModalShell>
    );
}

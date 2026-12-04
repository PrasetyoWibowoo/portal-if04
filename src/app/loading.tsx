export default function Loading() {
    return (
        <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]" aria-busy="true" aria-label="Memuat jadwal dan tugas kelas">
            <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
                    <div className="h-8 w-40 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                    <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                        <div className="h-10 w-20 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                    </div>
                </div>
            </header>

            <main id="main-content" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-4">
                <div className="h-24 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                <div className="h-11 rounded-xl bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 space-y-3">
                        <div className="h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                        <div className="h-32 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                        <div className="h-32 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    </div>
                    <div className="lg:col-span-5 space-y-3">
                        <div className="h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                        <div className="h-28 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                        <div className="h-28 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    </div>
                </div>
            </main>
        </div>
    );
}

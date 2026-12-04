export default function TugasLoading() {
    return (
        <div
            className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]"
            aria-busy="true"
            aria-label="Memuat daftar tugas IF-04"
        >
            <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
                    <div className="h-8 w-44 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                    <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                        <div className="h-10 w-20 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 animate-pulse" />
                    </div>
                </div>
            </header>

            <main id="main-content" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-4">
                <div className="h-28 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-6 h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                    <div className="md:col-span-3 h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                    <div className="md:col-span-3 h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                </div>
                <div className="h-11 rounded-xl bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                </div>
            </main>
        </div>
    );
}

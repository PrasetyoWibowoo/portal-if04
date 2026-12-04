export default function AdminLoading() {
    return (
        <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]" aria-busy="true" aria-label="Memuat panel admin">
            <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950" />
            <main id="main-content" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-4">
                <div className="h-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                <div className="h-11 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                    <div className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
                </div>
            </main>
        </div>
    );
}

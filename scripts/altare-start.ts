import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const bunBin = process.execPath;
const packageJsonPath = path.join(rootDir, "package.json");
const prismaBin = path.join(rootDir, "node_modules", "prisma", "build", "index.js");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
const buildIdPath = path.join(rootDir, ".next", "BUILD_ID");
const commitStampPath = path.join(rootDir, ".next", ".altare-built-commit");
const port = process.env.SERVER_PORT || process.env.PORT || "3000";

function runStep(label: string, args: string[]): void {
    console.log(`[altare-start] ${label}...`);
    const result = spawnSync(bunBin, args, {
        cwd: rootDir,
        stdio: "inherit",
        env: process.env,
    });
    if (result.status !== 0) {
        console.error(
            `[altare-start] Gagal pada tahap "${label}" (exit ${result.status ?? 1}).`
        );
        process.exit(result.status ?? 1);
    }
}

function getCurrentCommitHash(): string | null {
    const res = spawnSync("git", ["rev-parse", "HEAD"], {
        cwd: rootDir,
        encoding: "utf8",
    });
    if (res.status === 0 && res.stdout) {
        return res.stdout.trim();
    }
    return null;
}

function getLatestMtimeMs(targetPath: string): number {
    if (!fs.existsSync(targetPath)) return 0;
    const stat = fs.statSync(targetPath);
    if (!stat.isDirectory()) return stat.mtimeMs;

    let latest = stat.mtimeMs;
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
        const full = path.join(targetPath, entry.name);
        const childMtime = entry.isDirectory()
            ? getLatestMtimeMs(full)
            : fs.statSync(full).mtimeMs;
        if (childMtime > latest) {
            latest = childMtime;
        }
    }
    return latest;
}

function needsBuild(currentCommit: string | null): boolean {
    if (!fs.existsSync(buildIdPath)) return true;
    if (currentCommit) {
        if (!fs.existsSync(commitStampPath)) return true;
        try {
            const lastBuiltCommit = fs.readFileSync(commitStampPath, "utf8").trim();
            return lastBuiltCommit !== currentCommit;
        } catch {
            return true;
        }
    }

    // Jika deploy via ZIP (tanpa folder .git), bandingkan waktu ubah file terbaru vs .next/BUILD_ID
    try {
        const buildTime = fs.statSync(buildIdPath).mtimeMs;
        const watchTargets = [
            path.join(rootDir, "src"),
            path.join(rootDir, "public"),
            path.join(rootDir, "prisma", "schema.prisma"),
            path.join(rootDir, "package.json"),
            path.join(rootDir, "next.config.ts"),
        ];
        const latestSourceTime = Math.max(...watchTargets.map(getLatestMtimeMs));
        return latestSourceTime > buildTime;
    } catch {
        return true;
    }
}

if (!fs.existsSync(packageJsonPath)) {
    const entries = fs.readdirSync(rootDir).join(", ");
    console.error(
        `[altare-start] ERROR: package.json tidak ditemukan di ${rootDir}. Isi folder saat ini: [${entries}]`
    );
    console.error(
        "[altare-start] Pastikan seluruh isi repo (package.json, src, prisma, scripts) ada langsung di /home/container, bukan di dalam subfolder."
    );
    process.exit(1);
}

if (!process.env.DATABASE_URL) {
    console.error(
        "[altare-start] ERROR: DATABASE_URL belum diset. Buat file .env di Files atau isi Environment Variables."
    );
    process.exit(1);
}

if (!fs.existsSync(prismaBin) || !fs.existsSync(nextBin)) {
    console.log(
        "[altare-start] Dependensi prisma/next belum ditemukan di node_modules, menjalankan bun install..."
    );
    runStep("Memasang dependensi (bun install)", ["install"]);
}

if (!fs.existsSync(prismaBin) || !fs.existsSync(nextBin)) {
    const nmPath = path.join(rootDir, "node_modules");
    const nmEntries = fs.existsSync(nmPath)
        ? fs.readdirSync(nmPath).slice(0, 30).join(", ")
        : "folder node_modules tidak ada";
    console.error(
        `[altare-start] ERROR: Dependensi masih belum lengkap setelah bun install. Isi node_modules: [${nmEntries}]`
    );
    process.exit(1);
}

runStep("Menyiapkan Prisma Client (lokal)", [prismaBin, "generate"]);
runStep("Sinkronisasi skema database PostgreSQL", [prismaBin, "db", "push"]);

if (process.env.AUTO_SEED === "1" || process.env.AUTO_SEED === "true") {
    runStep("Mengisi data awal jika database masih kosong", [
        path.join(rootDir, "prisma", "seed.ts"),
    ]);
}

const syncRoomsScript = path.join(rootDir, "scripts", "sync-official-rooms.ts");
if (fs.existsSync(syncRoomsScript)) {
    runStep("Memperbarui ruangan lama ke ruangan resmi PS1IF-14-REG-04", [
        syncRoomsScript,
    ]);
}

const currentCommit = getCurrentCommitHash();
if (needsBuild(currentCommit)) {
    runStep("Membangun aplikasi Next.js (production build)", [nextBin, "build"]);
    if (currentCommit) {
        fs.mkdirSync(path.dirname(commitStampPath), { recursive: true });
        fs.writeFileSync(commitStampPath, currentCommit, "utf8");
    }
} else {
    console.log("[altare-start] Build Next.js sudah terbaru, melewati next build.");
}

console.log(`[altare-start] Menjalankan Next.js di 0.0.0.0:${port}...`);
const child = spawn(bunBin, [nextBin, "start", "-H", "0.0.0.0", "-p", port], {
    cwd: rootDir,
    stdio: "inherit",
    env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: port,
    },
});

const forwardSignal = (signal: NodeJS.Signals) => {
    if (!child.killed) {
        child.kill(signal);
    }
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code) => {
    process.exit(code ?? 0);
});

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("Memulai pengisian data jadwal kuliah & tugas (seeding)...");

    const forceReset = process.env.FORCE_RESET_SEED === "true";
    const [existingSchedules, existingTasks] = await Promise.all([
        prisma.schedule.count(),
        prisma.task.count(),
    ]);

    if (!forceReset && (existingSchedules > 0 || existingTasks > 0)) {
        console.log(
            `Database sudah memiliki ${existingSchedules} jadwal dan ${existingTasks} tugas. Seeding dilewati agar data & progres mahasiswa tidak terhapus (set FORCE_RESET_SEED=true jika ingin reset total).`
        );
        return;
    }

    if (forceReset) {
        // Hapus data lama hanya jika FORCE_RESET_SEED=true diaktifkan secara eksplisit
        await prisma.schedule.deleteMany();
        await prisma.task.deleteMany();
    }

    // 1. Data Jadwal Kuliah Semester (Sesuai Timetable Resmi IF-04)
    const schedules = [
        // SENIN (1)
        {
            dayOfWeek: 1,
            startTime: "07:30",
            endTime: "09:30",
            courseName: "Algoritma dan Pemrograman 1",
            room: "R. Kuliah 201 (Gedung B Lt. 2)",
            lecturer: "Eka Sahputra (CAK1BAB3) [EKS]",
        },
        {
            dayOfWeek: 1,
            startTime: "13:30",
            endTime: "16:30",
            courseName: "Praktikum Algoritma dan Pemrograman 1",
            room: "Lab Komputer IF-1 (Gedung B Lt. 1)",
            lecturer: "Eka Sahputra & Asisten Lab (CAK1BAB3) [EKS]",
        },

        // SELASA (2)
        {
            dayOfWeek: 2,
            startTime: "07:30",
            endTime: "10:30",
            courseName: "Matematika Diskrit",
            room: "Ruang Kuliah 301 (Gedung C Lt. 3)",
            lecturer: "Yogo Dwi Prasetyo (CAK1EAB3) [YDO]",
        },
        {
            dayOfWeek: 2,
            startTime: "13:30",
            endTime: "16:30",
            courseName: "Kalkulus",
            room: "Ruang Kuliah 302 (Gedung C Lt. 3)",
            lecturer: "Dian Kartika Sari (CAK1CAB3) [DKI]",
        },

        // RABU (3)
        {
            dayOfWeek: 3,
            startTime: "07:30",
            endTime: "09:30",
            courseName: "Statistika",
            room: "Ruang Kuliah 204 (Gedung A Lt. 2)",
            lecturer: "Aminatus Sa'adah (CAK1HDB2) [AMS]",
        },

        // KAMIS (4)
        {
            dayOfWeek: 4,
            startTime: "06:30",
            endTime: "08:30",
            courseName: "Agama Islam",
            room: "Ruang Kuliah Utama 101 (Gedung Rektorat)",
            lecturer: "Rosyida Nur Azizah (UAKXACB2) [RON]",
        },
        {
            dayOfWeek: 4,
            startTime: "12:30",
            endTime: "15:30",
            courseName: "Logika Matematika",
            room: "Ruang Kuliah 205 (Gedung B Lt. 2)",
            lecturer: "Muhammad Raafi'u Firmansyah (CAK1DAB3) [MRZ]",
        },

        // JUM'AT (5)
        {
            dayOfWeek: 5,
            startTime: "07:30",
            endTime: "09:30",
            courseName: "Pancasila",
            room: "Ruang Kuliah 102 (Gedung C Lt. 1)",
            lecturer: "Mochammad Tholluth Syaifulloh (UBKXBCB2) [AUS]",
        },
        {
            dayOfWeek: 5,
            startTime: "14:30",
            endTime: "16:30",
            courseName: "Pendidikan Karakter",
            room: "Auditorium Lantai 2 (Gedung Utama)",
            lecturer: "Dedy Agung Prabowo (CAK1GDB2) [DAP]",
        },
    ];

    for (const schedule of schedules) {
        await prisma.schedule.create({ data: schedule });
    }

    // 2. Data Tugas Harian Sesuai Mata Kuliah & Deadline Nyata
    const now = new Date();

    // Deadlines
    const urgentDeadline = new Date(now.getTime() + 16 * 60 * 60 * 1000); // 16 jam lagi (<24 jam)
    const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const inFiveDays = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    const inSixDays = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
    const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const pastOne = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const pastTwo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);

    const LMS_URL = "https://lms.telkomuniversity.ac.id/";

    const tasks = [
        {
            courseName: "Algoritma dan Pemrograman 1",
            title: "Tugas 03: Implementasi Rekursi dan Pointer C++",
            description:
                "Selesaikan 5 problem set struktur data rekursi dan dynamic array di HackerRank/GitHub Classroom. Submit file .cpp dan screenshot pass all test cases.",
            deadline: urgentDeadline,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Praktikum Algoritma dan Pemrograman 1",
            title: "Laporan Modul 4: Analisis Algoritma Sorting & Searching",
            description:
                "Kumpulkan laporan praktikum format IEEE tentang komparasi waktu eksekusi QuickSort vs MergeSort menggunakan dataset 100.000 elemen acak.",
            deadline: inTwoDays,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Matematika Diskrit",
            title: "Latihan 4: Pewarnaan Graf & Pohon Rentang Minimum",
            description:
                "Kerjakan soal latihan bab Graf pohon rentang menggunakan algoritma Kruskal dan Prim. Tulis tangan rapi pada kertas double folio lalu scan PDF.",
            deadline: inThreeDays,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Kalkulus",
            title: "Problem Set 5: Turunan Implisit & Nilai Ekstrim Lokal",
            description:
                "Selesaikan 10 soal turunan implisit dan masalah optimasi nilai ekstrim fungsi dua variabel dari buku teks Thomas' Calculus bab 4.",
            deadline: inFiveDays,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Statistika",
            title: "Tugas Analisis: Distribusi Normal & Uji Hipotesis RStudio",
            description:
                "Lakukan uji hipotesis dua sampel independen menggunakan dataset survei mahasiswa. Lampirkan script R markdown beserta interpretasi output p-value.",
            deadline: inSixDays,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Logika Matematika",
            title: "Tugas 2: Tabel Kebenaran & Pembuktian Deduksi Alami",
            description:
                "Buktikan keabsahan argumen proposisional menggunakan aturan Inferensi Modus Ponens, Tollens, dan Resolusi Logika Predikat.",
            deadline: inSevenDays,
            submissionUrl: LMS_URL,
            isCompleted: false,
        },
        {
            courseName: "Pancasila",
            title: "Esai Ilmiah: Pengamalan Sila ke-3 dalam Keberagaman Kampus",
            description:
                "Tulis esai reflektif 1.500 kata mengenai peran mahasiswa informatika dalam menjaga persatuan bangsa di era disrupsi digital dan media sosial.",
            deadline: pastOne,
            submissionUrl: LMS_URL,
            isCompleted: true,
        },
        {
            courseName: "Pendidikan Karakter",
            title: "Refleksi Diri: Penerapan Kebiasaan Proaktif (7 Habits)",
            description:
                "Susun jurnal refleksi mingguan mengenai manajemen waktu akademik dan penerapan prinsip proaktif dalam tugas kelompok perkuliahan.",
            deadline: pastTwo,
            submissionUrl: LMS_URL,
            isCompleted: true,
        },
    ];

    for (const task of tasks) {
        await prisma.task.create({ data: task });
    }

    console.log("Pengisian data jadwal & tugas berhasil! 9 jadwal dan 8 tugas tersimpan.");
}

main()
    .catch((e) => {
        console.error("Gagal melakukan seeding:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface OfficialRoomEntry {
    dayOfWeek: number;
    startTime: string;
    courseName: string;
    legacyRooms: string[];
    newRoom: string;
    legacyLecturers?: string[];
    newLecturer?: string;
}

const OFFICIAL_UPDATES: OfficialRoomEntry[] = [
    {
        dayOfWeek: 1,
        startTime: "07:30",
        courseName: "Algoritma dan Pemrograman 1",
        legacyRooms: ["R. Kuliah 201 (Gedung B Lt. 2)"],
        newRoom: "IOT-202",
    },
    {
        dayOfWeek: 1,
        startTime: "13:30",
        courseName: "Praktikum Algoritma dan Pemrograman 1",
        legacyRooms: ["Lab Komputer IF-1 (Gedung B Lt. 1)"],
        newRoom: "L-MM",
    },
    {
        dayOfWeek: 2,
        startTime: "07:30",
        courseName: "Matematika Diskrit",
        legacyRooms: ["Ruang Kuliah 301 (Gedung C Lt. 3)"],
        newRoom: "REK-306",
    },
    {
        dayOfWeek: 2,
        startTime: "13:30",
        courseName: "Kalkulus",
        legacyRooms: ["Ruang Kuliah 302 (Gedung C Lt. 3)"],
        newRoom: "REK-307",
    },
    {
        dayOfWeek: 3,
        startTime: "07:30",
        courseName: "Statistika",
        legacyRooms: ["Ruang Kuliah 204 (Gedung A Lt. 2)"],
        newRoom: "REK-305",
    },
    {
        dayOfWeek: 4,
        startTime: "06:30",
        courseName: "Agama Islam",
        legacyRooms: ["Ruang Kuliah Utama 101 (Gedung Rektorat)"],
        newRoom: "REK-301",
    },
    {
        dayOfWeek: 4,
        startTime: "12:30",
        courseName: "Logika Matematika",
        legacyRooms: ["Ruang Kuliah 205 (Gedung B Lt. 2)"],
        newRoom: "REK-306",
    },
    {
        dayOfWeek: 5,
        startTime: "07:30",
        courseName: "Pancasila",
        legacyRooms: ["Ruang Kuliah 102 (Gedung C Lt. 1)"],
        newRoom: "REK-401",
        legacyLecturers: [
            "Arif Munandar, S.H., M.H. (UBKXBCB2)",
            "Mochammad Tholluth Syaifulloh (UBKXBCB2) [AUS]",
        ],
        newLecturer: "Mochammad Tholluth Syaifulloh (UBKXBCB2) [AUS / MCI]",
    },
    {
        dayOfWeek: 5,
        startTime: "14:30",
        courseName: "Pendidikan Karakter",
        legacyRooms: ["Auditorium Lantai 2 (Gedung Utama)"],
        newRoom: "IOT-102",
    },
];

async function main() {
    let updatedCount = 0;

    for (const item of OFFICIAL_UPDATES) {
        const roomResult = await prisma.schedule.updateMany({
            where: {
                dayOfWeek: item.dayOfWeek,
                startTime: item.startTime,
                courseName: item.courseName,
                room: { in: item.legacyRooms },
            },
            data: { room: item.newRoom },
        });
        updatedCount += roomResult.count;

        if (item.legacyLecturers && item.newLecturer) {
            await prisma.schedule.updateMany({
                where: {
                    dayOfWeek: item.dayOfWeek,
                    startTime: item.startTime,
                    courseName: item.courseName,
                    lecturer: { in: item.legacyLecturers },
                },
                data: { lecturer: item.newLecturer },
            });
        }
    }

    if (updatedCount > 0) {
        console.log(
            `[sync-rooms] Berhasil memperbarui ${updatedCount} ruangan lama ke ruangan resmi PS1IF-14-REG-04.`
        );
    } else {
        console.log("[sync-rooms] Semua ruangan sudah terbaru atau telah disesuaikan admin.");
    }
}

main()
    .catch((err) => {
        console.error("[sync-rooms] Gagal menyinkronkan ruangan lama:", err);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

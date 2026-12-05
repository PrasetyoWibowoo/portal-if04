import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Portal Kelas IF-04",
        short_name: "IF-04",
        description:
            "Portal ringkas jadwal kuliah dan pelacak tugas mahasiswa IF-04 semester ganjil.",
        start_url: "/",
        display: "standalone",
        background_color: "#fafafa",
        theme_color: "#09090b",
        orientation: "portrait-primary",
        lang: "id",
        icons: [
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
        shortcuts: [
            {
                name: "Jadwal Kuliah",
                short_name: "Jadwal",
                description: "Buka jadwal kuliah harian dan mingguan IF-04",
                url: "/jadwal",
                icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
            },
            {
                name: "Tugas & Deadline",
                short_name: "Tugas",
                description: "Buka daftar tugas dan deadline kelas IF-04",
                url: "/tugas",
                icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
            },
        ],
    };
}

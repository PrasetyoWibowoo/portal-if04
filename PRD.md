# PRD — Website Jadwal Kuliah & Manajemen Tugas Harian

## 1. Tujuan Produk
Portal web ringan, cepat, dan minimalis untuk satu kelas agar mahasiswa dapat melihat jadwal harian dan daftar tugas aktif tanpa login, sementara pengurus kelas (sekretaris/komting) dapat memperbarui tugas setiap hari melalui halaman admin khusus.

## 2. Skema Database (`prisma/schema.prisma`)
Gunakan PostgreSQL (kompatibel dengan Altare Cloud DB dan Supabase):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Schedule {
  id         String   @id @default(cuid())
  dayOfWeek  Int      // 1 = Senin, 2 = Selasa, ..., 7 = Minggu
  startTime  String   // Format "08:00"
  endTime    String   // Format "10:30"
  courseName String   // Nama Mata Kuliah
  room       String   // Ruang kelas / Link Zoom
  lecturer   String?  // Nama Dosen (opsional)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}

model Task {
  id            String   @id @default(cuid())
  courseName    String   // Nama Mata Kuliah terkait
  title         String   // Judul singkat tugas
  description   String   // Detail instruksi tugas
  deadline      DateTime // Tanggal & jam pengumpulan
  submissionUrl String?  // Link pengumpulan (GDrive / LMS / Classroom)
  isCompleted   Boolean  @default(false) // Status arsip kelas
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
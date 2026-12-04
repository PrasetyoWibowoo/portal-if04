# Portal Kelas IF-04 (Jadwal Kuliah & Pelacak Tugas)

Portal web ringan berbasis Next.js App Router, TypeScript, Tailwind CSS v4, dan Prisma ORM (PostgreSQL) untuk menampilkan jadwal kuliah harian/mingguan dan daftar tugas kelas IF-04.

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL`, `ADMIN_PASSWORD`, dan `STUDENT_SESSION_SECRET`.
2. Pasang dependensi:
   ```bash
   bun install
   ```
3. Terapkan skema database ke PostgreSQL dan isi data awal (opsional saat database kosong):
   ```bash
   bunx prisma db push
   bun run seed
   ```
4. Jalankan server pengembangan:
   ```bash
   bun run dev
   ```

## Persiapan Hosting (Production)

1. Siapkan database PostgreSQL cloud (mis. Supabase, Neon, atau Railway).
2. Set Environment Variables pada platform hosting:
   - `DATABASE_URL`
   - `ADMIN_PASSWORD` (wajib, gunakan kata sandi kuat)
   - `STUDENT_SESSION_SECRET` (disarankan string acak panjang)
3. Sinkronkan skema tabel ke database production:
   ```bash
   bunx prisma db push
   ```
4. Jalankan build dan server production:
   ```bash
   bun run build
   bun run start
   ```
5. Endpoint health check tersedia di `GET /api/health` untuk memantau koneksi aplikasi dan database.

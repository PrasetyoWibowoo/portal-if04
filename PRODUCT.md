# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Mahasiswa Kelas IF-04 (Semester Ganjil, Mahasiswa Baru):** Mengakses portal dari ponsel atau laptop tanpa login untuk melihat jadwal kuliah hari ini, ruangan, dosen pengampu, serta daftar tugas dan tenggat waktunya.
- **Pengurus Kelas (Komting / Sekretaris):** Mengelola jadwal kuliah mingguan serta mempublikasikan dan memperbarui daftar tugas melalui halaman admin terproteksi kata sandi.

## Product Purpose

Menyediakan portal kelas yang ringkas, cepat, dan mudah dipindai dalam satu layar agar mahasiswa baru IF-04 selalu mengetahui jadwal perkuliahan berjalan, kelas berikutnya, dan tenggat tugas aktif tanpa harus menggulir banyak bagian berulang.

## Positioning

Portal khusus satu kelas IF-04 yang menggabungkan jadwal kuliah harian, tugas terkait per mata kuliah, matriks mingguan, dan rekap siap kirim ke grup WhatsApp dalam satu antarmuka ringkas tanpa login mahasiswa.

## Operating Context

- Mahasiswa umumnya membuka portal di ponsel (320px - 430px) sebelum atau di sela perkuliahan untuk mengecek jam masuk, ruang kelas, dan tugas mendesak.
- Rekap tugas rutin dibagikan ke grup WhatsApp kelas melalui format teks siap tempel.
- Mahasiswa dapat membuat profil atau masuk menggunakan **Nama + PIN (4-6 angka)** melalui cookie HTTP-only terverifikasi sehingga sapaan beranda dan progres centang tugas tersimpan permanen di database PostgreSQL lintas perangkat.

## Capabilities and Constraints

- **Stack:** Next.js App Router, TypeScript strict, Tailwind CSS v4, Prisma ORM (PostgreSQL).
- **Publik:** Melihat jadwal per hari atau matriks mingguan tanpa wajib login; mahasiswa dapat membuat/masuk profil **Nama + PIN** (`Student` + `StudentTaskProgress`) untuk menyapa personal dan menyimpan progres tugas secara permanen di database server, serta mengekspor rekap ke WhatsApp.
- **Admin (`/admin`):** Autentikasi cookie HTTP-only berbasis `ADMIN_PASSWORD` untuk CRUD jadwal (`Schedule`) dan tugas (`Task`) dengan pilihan mata kuliah otomatis + opsi manual.
- **Kontrak Desain & Aksesibilitas:** Bahasa Indonesia alami tanpa karakter em dash, target sentuh minimum 44px, kontras teks WCAG AA (>= 4.5:1), dukungan penuh keyboard dan `prefers-reduced-motion`, serta mode terang dan gelap yang setara.

## Brand Commitments

- Identitas kelas: **IF-04** dengan logo `/logo.jpg`.
- Periode aktif: **Semester Ganjil (Mahasiswa Baru)**.

## Evidence on Hand

- Skema database di `prisma/schema.prisma` (`Schedule` dan `Task`).
- Logo kelas resmi di `public/logo.jpg`.
- Link pengumpulan tugas resmi tunggal diarahkan ke LMS Telkom University (`https://lms.telkomuniversity.ac.id/`).
- Tidak ada tautan eksternal Drive/grup WhatsApp yang diverifikasi saat ini; tautan dummy tidak ditampilkan sampai tautan resmi tersedia.

## Product Principles

1. **Jadwal dan tugas langsung terlihat:** Kurangi tajuk dan kartu ringkasan berulang agar daftar jadwal dan tugas langsung muncul di bagian atas layar.
2. **Satu informasi di satu tempat:** Hindari mengulang status kelas berjalan, metrik tugas, dan tombol ekspor yang sama di beberapa kotak berbeda.
3. **Ringkas tanpa menghilangkan kelengkapan:** Semua aksi penting (filter hari, filter status tugas, pencarian, matriks mingguan, tautan pengumpulan, salin/bagikan WA) tetap tersedia dalam kontrol yang padat dan jelas.
4. **Ramah ponsel sejak awal:** Kontrol utama mudah dijangkau jempol dengan target sentuh minimal 44px dan bebas geser horizontal di layar 320px.

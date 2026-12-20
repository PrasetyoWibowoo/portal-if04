# Widget Android Portal Kelas IF-04

Proyek Android Studio pendamping untuk memasang **2 widget terpisah** di layar utama HP Android:
1. **Jadwal IF-04 (Kelas & Ruang):** menampilkan kelas yang sedang berlangsung (atau berikutnya, termasuk fallback jadwal hari kuliah berikutnya), jam kuliah, badge kode ruang kelas (`IOT-202`, `L-MM`, `REK-306`, dll.), dan kode dosen.
2. **Tugas IF-04 (Deadline):** menampilkan daftar tugas aktif dengan indikator warna urgensi dan tenggat waktu terdekat. Setiap baris tugas dapat diketuk untuk langsung membuka link pengumpulan atau halaman tugas.

## Fitur Tambahan

- **Notifikasi Lokal Otomatis:** pengingat kelas (mulai <= 30 menit beserta ruangannya), deadline mendesak (< 24 jam), dan tugas baru. Dilengkapi sakelar aktif/nonaktif, izin notifikasi Android 13+, dan tombol **Tes Notifikasi**.
- **Pasang Widget 1-Ketuk:** tombol di dalam aplikasi untuk menyematkan widget Jadwal atau Tugas langsung ke layar utama (Android 8+).
- **Elemen Widget Interaktif:** tombol refresh memberi umpan balik `Memperbarui...`, serta pintasan footer langsung ke **Tugas**, **Jadwal**, dan **LMS**.
- **Data UTF-8 Bersih (ASCII-safe):** mencegah simbol rusak pada teks widget maupun notifikasi.

## Unduh Langsung APK (Tanpa Android Studio)

APK terbaru dibangun otomatis lewat GitHub Actions (`.github/workflows/build-android-widget.yml`) setiap kali ada perubahan di folder `android-widget/`:

- Link unduh langsung: `https://github.com/PrasetyoWibowoo/portal-if04/releases/download/android-widget-latest/portal-if04-widget.apk`
- Halaman rilis: `https://github.com/PrasetyoWibowoo/portal-if04/releases/tag/android-widget-latest`

Jika aplikasi Widget IF-04 versi lama sudah terpasang dan Android menolak pembaruan karena perbedaan debug keystore, hapus dulu aplikasi lama lalu pasang APK terbaru.

## Cara Build File `.apk` Manual di Android Studio

1. Buka **Android Studio** > **Open** > pilih folder `android-widget` ini.
2. Tunggu Gradle Sync selesai.
3. Klik menu **Build** > **Build Bundle(s) / APK(s)** > **Build APK(s)**.
4. Setelah selesai, klik tulisan **locate** di notifikasi pojok kanan bawah (file berada di `app/build/outputs/apk/debug/app-debug.apk`).
5. Bagikan file `.apk` tersebut ke grup WhatsApp kelas IF-04.
6. Setelah diinstall di HP Android, buka aplikasi **Widget IF-04** untuk mengaktifkan notifikasi dan memasang **Jadwal IF-04** / **Tugas IF-04** lewat tombol 1-ketuk (atau tekan & tahan layar utama > pilih **Widget**).

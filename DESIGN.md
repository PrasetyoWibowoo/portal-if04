---
name: Portal Kelas IF-04
description: Sistem desain antarmuka ringkas untuk jadwal kuliah dan pelacak tugas mahasiswa IF-04 semester ganjil.
colors:
  canvas-light: "#fafafa"
  surface-light: "#ffffff"
  surface-muted-light: "#f4f4f5"
  ink-light: "#09090b"
  ink-muted-light: "#52525b"
  border-light: "#e4e4e7"
  canvas-dark: "#09090b"
  surface-dark: "#121215"
  surface-muted-dark: "#18181b"
  ink-dark: "#f4f4f5"
  ink-muted-dark: "#a1a1aa"
  border-dark: "#27272a"
  accent: "#047857"
  accent-dark: "#10b981"
  warning: "#b45309"
  danger: "#be123c"
typography:
  headline:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0em"
  chip:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
    height: "44px"
  card-surface:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: Portal Kelas IF-04

## Overview

**Creative North Star: "Agenda Akademik Ringkas"**
**Design Read:** Utility web portal (Operate mode) untuk mahasiswa IF-04 semester ganjil dan pengurus kelas, bergaya agenda editorial yang tenang, dial `ENERGY 1 / RHYTHM 2 / MOTION 2` (diperkaya animasi splash pembuka menggambar logo dengan pensil, transisi scroll halus, serta mikro-interaksi yang tunduk pada `prefers-reduced-motion`).

Antarmuka mengutamakan pemindaian cepat tanpa hiasan berlebih: dasar netral `zinc` memberi ruang lega untuk jadwal dan tenggat tugas, satu warna aksen `emerald` menandai aksi utama serta kelas yang sedang berlangsung, dan warna semantik `amber`/`rose` hanya muncul saat tenggat mendekat atau mendesak.

**Key Characteristics:**
- Permukaan datar dengan batas tipis 1px (`1px solid var(--border)`), tanpa kartu bersarang.
- Angka jam, durasi, dan penghitung memakai monospace tabular (`tabular-nums`).
- Animasi pembuka menulis logo presisi saat sesi baru, scroll halus (`scroll-behavior: smooth`), serta transisi terarah 150ms-350ms tanpa animasi berulang terus-menerus (`ping`/`pulse`).

## Colors

Palet netral monokromatik dengan satu aksen fungsional `emerald` dan dua penanda status semantik (`amber` untuk segera, `rose` untuk mendesak/bahaya).

### Primary
- **Emerald Action** (`#047857` terang / `#10b981` gelap): Tombol aksi utama (`Ekspor Rekap WA`), tautan pengumpulan tugas, indikator kelas aktif, dan status tugas selesai dengan rasio kontras WCAG AA (>= 4.5:1).

### Neutral
- **Canvas** (`#fafafa` terang / `#09090b` gelap): Latar halaman utama.
- **Surface** (`#ffffff` terang / `#121215` gelap): Latar kartu jadwal, tugas, navbar, dan modal.
- **Muted Surface** (`#f4f4f5` terang / `#18181b` gelap): Latar segmented control dan chip metadata.
- **Primary Ink** (`#09090b` terang / `#f4f4f5` gelap): Judul mata kuliah, judul tugas, dan teks utama.
- **Secondary Ink** (`#52525b` terang / `#a1a1aa` gelap): Metadata waktu, dosen, deskripsi, dan label sekunder dengan kontras >= 4.5:1.
- **Hairline Border** (`#e4e4e7` terang / `#27272a` gelap): Pemisah 1px antar kartu dan baris internal.

**The Single-Accent Discipline Rule.** Aksen emerald hanya dipakai untuk aksi utama, status berlangsung, dan penyelesaian, tidak untuk dekorasi latar.

## Typography

**Display & Body Font:** `IBM Plex Sans` (sans-serif) dengan fallback sistem.
**Data / Time Font:** `IBM Plex Mono` khusus untuk jam kuliah, durasi, ruang/kode, dan penghitung angka.

### Hierarchy
- **Headline (`h1`)**: 700, `1.375rem - 1.5rem`, tracking `-0.02em`, maksimal 1 per halaman.
- **Section Heading (`h2`)**: 700, `1rem - 1.0625rem`, memisahkan bagian Jadwal Kuliah dan Tugas & Deadline.
- **Card Title (`h3`)**: 600, `0.9375rem - 1rem`, nama mata kuliah dan judul tugas.
- **Body**: 400, `0.8125rem - 0.875rem`, instruksi tugas dan catatan.
- **Label / Metadata**: 500, `0.75rem` (minimum `0.6875rem` untuk chip padat).

## Layout

- Lebar kontainer maksimal `max-w-6xl` (`1152px`) dengan padding horizontal `px-4 sm:px-6`.
- Pada mode default di desktop (`>= 1024px`), Jadwal Kuliah (7 kolom) dan Tugas & Deadline (5 kolom) tampil berdampingan dalam satu bidang pandang.
- Pada layar ponsel (`320px - 767px`), tata letak mengalir satu kolom dengan navigasi cepat ke bagian jadwal/tugas dan tap target minimal `44px`.

## Elevation & Depth

Permukaan datar berbasis hairline border `1px` tanpa tumpukan bayangan berat (`box-shadow` hanya untuk popover dan modal melayang).

**The Single-Boundary Rule.** Setiap kartu memakai tepat 1 garis tepi 1px (`border`), bukan gabungan border dan bayangan besar, dan tidak ada kartu di dalam kartu.

## Shapes

- Kartu dan modal: `rounded-xl` (`12px`).
- Tombol, input, tab kontrol, dan tombol aksi: `rounded-lg` (`8px`).
- Badge status kecil: `rounded-md` (`6px`) atau `rounded-full` khusus penanda status ringkas.

## Components

### Buttons
- Tinggi minimum `44px` (`min-h-[44px]`), padding horizontal `12px-16px`, transisi `150ms`, cursor pointer aktif, dan focus ring jelas.

### Cards / Containers
- Padding internal `14px-16px` (`p-3.5 sm:p-4`), pemisah antar item internal menggunakan garis tipis `border-t`, bukan sub-kartu baru.

### Navigation
- Sticky top bar setinggi `56px` (`h-14`) berisi identitas IF-04, tautan langsung ke halaman aktif (`Beranda` `/`, `Jadwal` `/jadwal`, `Tugas` `/tugas`), pusat notifikasi, portal admin, dan pengalih tema terang/gelap (lengkap dengan navigasi seluler ringkas pada layar sempit).

## Do's and Don'ts

### Do:
- **Do** gunakan tanda hubung biasa (`-`) untuk rentang waktu (`07:30 - 09:30 WIB`).
- **Do** pastikan setiap elemen interaktif memiliki tinggi sentuh minimal `44px` dan fokus keyboard terlihat jelas.
- **Do** hentikan animasi non-esensial saat `prefers-reduced-motion: reduce` aktif.

### Don't:
- **Don't** gunakan karakter em dash di teks UI.
- **Don't** pasang animasi `ping`/`pulse` tak terbatas, ikon generik `Sparkles`, atau `backdrop-blur` di lebih dari 1-2 elemen sekaligus.
- **Don't** membuat kartu di dalam kartu atau mengulang informasi status kelas/tombol ekspor di banyak tempat.

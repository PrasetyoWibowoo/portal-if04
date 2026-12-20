-- Pembaruan ruangan dan kode dosen resmi PS1IF-14-REG-04
-- Aman dijalankan di Neon SQL Editor: tidak menghapus Tugas maupun Progres Mahasiswa.

UPDATE "Schedule" AS s
SET "room" = v."room",
    "lecturer" = v."lecturer",
    "updatedAt" = NOW()
FROM (VALUES
  (1, '07:30', 'Algoritma dan Pemrograman 1', 'IOT-202', 'Eka Sahputra (CAK1BAB3) [EKS]'),
  (1, '13:30', 'Praktikum Algoritma dan Pemrograman 1', 'L-MM', 'Eka Sahputra & Asisten Lab (CAK1BAB3) [EKS]'),
  (2, '07:30', 'Matematika Diskrit', 'REK-306', 'Yogo Dwi Prasetyo (CAK1EAB3) [YDO]'),
  (2, '13:30', 'Kalkulus', 'REK-307', 'Dian Kartika Sari (CAK1CAB3) [DKI]'),
  (3, '07:30', 'Statistika', 'REK-305', 'Aminatus Sa''adah (CAK1HDB2) [AMS]'),
  (4, '06:30', 'Agama Islam', 'REK-301', 'Rosyida Nur Azizah (UAKXACB2) [RON]'),
  (4, '12:30', 'Logika Matematika', 'REK-306', 'Muhammad Raafi''u Firmansyah (CAK1DAB3) [MRZ]'),
  (5, '07:30', 'Pancasila', 'REK-401', 'Mochammad Tholluth Syaifulloh (UBKXBCB2) [AUS / MCI]'),
  (5, '14:30', 'Pendidikan Karakter', 'IOT-102', 'Dedy Agung Prabowo (CAK1GDB2) [DAP]')
) AS v("dayOfWeek", "startTime", "courseName", "room", "lecturer")
WHERE s."dayOfWeek" = v."dayOfWeek"
  AND s."startTime" = v."startTime"
  AND s."courseName" = v."courseName";

-- Jika ada jadwal resmi yang belum ada (mis. sempat terhapus), sisipkan ulang tanpa mendobelkan.
INSERT INTO "Schedule" ("id", "dayOfWeek", "startTime", "endTime", "courseName", "room", "lecturer", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, v."dayOfWeek", v."startTime", v."endTime", v."courseName", v."room", v."lecturer", NOW(), NOW()
FROM (VALUES
  (1, '07:30', '09:30', 'Algoritma dan Pemrograman 1', 'IOT-202', 'Eka Sahputra (CAK1BAB3) [EKS]'),
  (1, '13:30', '16:30', 'Praktikum Algoritma dan Pemrograman 1', 'L-MM', 'Eka Sahputra & Asisten Lab (CAK1BAB3) [EKS]'),
  (2, '07:30', '10:30', 'Matematika Diskrit', 'REK-306', 'Yogo Dwi Prasetyo (CAK1EAB3) [YDO]'),
  (2, '13:30', '16:30', 'Kalkulus', 'REK-307', 'Dian Kartika Sari (CAK1CAB3) [DKI]'),
  (3, '07:30', '09:30', 'Statistika', 'REK-305', 'Aminatus Sa''adah (CAK1HDB2) [AMS]'),
  (4, '06:30', '08:30', 'Agama Islam', 'REK-301', 'Rosyida Nur Azizah (UAKXACB2) [RON]'),
  (4, '12:30', '15:30', 'Logika Matematika', 'REK-306', 'Muhammad Raafi''u Firmansyah (CAK1DAB3) [MRZ]'),
  (5, '07:30', '09:30', 'Pancasila', 'REK-401', 'Mochammad Tholluth Syaifulloh (UBKXBCB2) [AUS / MCI]'),
  (5, '14:30', '16:30', 'Pendidikan Karakter', 'IOT-102', 'Dedy Agung Prabowo (CAK1GDB2) [DAP]')
) AS v("dayOfWeek", "startTime", "endTime", "courseName", "room", "lecturer")
WHERE NOT EXISTS (
  SELECT 1 FROM "Schedule" s
  WHERE s."dayOfWeek" = v."dayOfWeek"
    AND s."startTime" = v."startTime"
    AND s."courseName" = v."courseName"
);

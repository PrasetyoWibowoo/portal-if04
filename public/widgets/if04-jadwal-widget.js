// Widget Jadwal & Ruangan IF-04 untuk iOS (Scriptable)
// Bebas simbol rusak (100% ASCII), semua elemen bisa diketuk, ada cache offline & notif kelas!
// Cara pasang:
// 1. Install "Scriptable" gratis di App Store
// 2. Buat script baru (+), tempel seluruh kode ini (hapus kode lama jika update)
// 3. Jalankan sekali di Scriptable untuk aktifkan izin notifikasi & cek preview
// 4. Tambah Widget Scriptable (Medium/Large disarankan) di Home Screen, pilih script ini

const API_URL = "https://if4.web.id/api/widget";
const DEFAULT_PORTAL = "https://if4.web.id";
const DEFAULT_LMS = "https://lms.telkomuniversity.ac.id/";
const ENABLE_NOTIFICATIONS = true;
const REMIND_BEFORE_MINUTES = 15;

const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "if04_widget_cache.json");
const notifStatePath = fm.joinPath(fm.documentsDirectory(), "if04_jadwal_notif_state.json");

const bgColor = Color.dynamic(new Color("#ffffff"), new Color("#121215"));
const cardMutedBg = Color.dynamic(new Color("#f4f4f5"), new Color("#1c1c21"));
const textPrimary = Color.dynamic(new Color("#09090b"), new Color("#f4f4f5"));
const textMuted = Color.dynamic(new Color("#52525b"), new Color("#a1a1aa"));
const emerald = Color.dynamic(new Color("#047857"), new Color("#34d399"));
const emeraldBg = Color.dynamic(new Color("#d1fae5"), new Color("#064e3b"));
const amber = Color.dynamic(new Color("#b45309"), new Color("#fbbf24"));
const amberBg = Color.dynamic(new Color("#fef3c7"), new Color("#451a03"));
const borderMuted = Color.dynamic(new Color("#e4e4e7"), new Color("#27272a"));

function safeText(val, fallback) {
  if (val === null || val === undefined) return fallback || "";
  return String(val)
    .replace(/[\u2022\u00B7]/g, "|")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function loadJsonFile(filePath, fallback) {
  try {
    if (!fm.fileExists(filePath)) return fallback;
    return JSON.parse(fm.readString(filePath));
  } catch {
    return fallback;
  }
}

function saveJsonFile(filePath, data) {
  try {
    fm.writeString(filePath, JSON.stringify(data));
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
}

function addChip(parent, label, fgColor, bgCol, targetUrl) {
  const box = parent.addStack();
  box.backgroundColor = bgCol;
  box.cornerRadius = 5;
  box.setPadding(2, 6, 2, 6);
  if (targetUrl) box.url = targetUrl;
  const txt = box.addText(safeText(label, "-"));
  txt.font = Font.semiboldSystemFont(10);
  txt.textColor = fgColor;
  txt.lineLimit = 1;
  return box;
}

function addDot(parent, color, size) {
  const dot = parent.addStack();
  const s = size || 6;
  dot.size = new Size(s, s);
  dot.cornerRadius = s / 2;
  dot.backgroundColor = color;
  return dot;
}

function parseTodayClassDate(dateKey, hhmm) {
  const dp = String(dateKey || "").split("-").map(Number);
  const tp = String(hhmm || "").split(":").map(Number);
  if (dp.length !== 3 || tp.length < 2) return null;
  if (!dp[0] || !dp[1] || !dp[2] || isNaN(tp[0]) || isNaN(tp[1])) return null;
  // Waktu jadwal selalu dalam WIB (UTC+07:00)
  const iso =
    String(dp[0]).padStart(4, "0") + "-" +
    String(dp[1]).padStart(2, "0") + "-" +
    String(dp[2]).padStart(2, "0") + "T" +
    String(tp[0]).padStart(2, "0") + ":" +
    String(tp[1]).padStart(2, "0") + ":00+07:00";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

async function scheduleClassNotifications(data) {
  if (!ENABLE_NOTIFICATIONS) return 0;
  const todayList = Array.isArray(data.todaySchedules) ? data.todaySchedules : [];
  if (todayList.length === 0) return 0;

  const state = loadJsonFile(notifStatePath, { sent: [] });
  const sentSet = new Set(Array.isArray(state.sent) ? state.sent : []);
  const dateKey = safeText(data.dateKey, "today");
  const portalBase = safeText(data.portalUrl, DEFAULT_PORTAL);
  const now = new Date();
  let scheduledNow = 0;

  for (const s of todayList) {
    if (s.isPast || s.isOngoing) continue;
    const notifId = "if04-class-" + dateKey + "-" + safeText(s.id, s.startTime);
    if (sentSet.has(notifId)) continue;

    const startDate = parseTodayClassDate(dateKey, s.startTime);
    if (!startDate) continue;

    const triggerDate = new Date(startDate.getTime() - REMIND_BEFORE_MINUTES * 60 * 1000);
    const msUntilStart = startDate.getTime() - now.getTime();
    if (msUntilStart <= 0) continue;

    const course = safeText(s.courseName, "Kuliah");
    const room = safeText(s.room, "-");
    const lec = safeText(s.lecturerCode, "");
    const title = lec
      ? "Kuliah " + REMIND_BEFORE_MINUTES + " mnt lagi: " + course + " [" + lec + "]"
      : "Kuliah " + REMIND_BEFORE_MINUTES + " mnt lagi: " + course;
    const body = "Ruang: " + room + " | " + safeText(s.startTime) + " - " + safeText(s.endTime) + " WIB";

    try {
      const n = new Notification();
      n.identifier = notifId;
      n.title = title;
      n.body = body;
      n.sound = "default";
      n.openURL = portalBase + "/jadwal?hari=" + String(data.dayOfWeek || 1);
      n.threadIdentifier = "if04-jadwal";

      if (triggerDate.getTime() > now.getTime() + 5000) {
        n.setTriggerDate(triggerDate);
        await n.schedule();
        sentSet.add(notifId);
        scheduledNow += 1;
      } else if (msUntilStart <= REMIND_BEFORE_MINUTES * 60 * 1000) {
        n.title = "Segera mulai: " + course;
        await n.schedule();
        sentSet.add(notifId);
        scheduledNow += 1;
      }
    } catch {
      // Abaikan jika izin notifikasi belum diberikan
    }
  }

  saveJsonFile(notifStatePath, {
    updatedAt: now.toISOString(),
    sent: Array.from(sentSet).slice(-80),
  });
  return scheduledNow;
}

async function fetchWidgetData() {
  try {
    const req = new Request(API_URL);
    req.timeoutInterval = 10;
    const json = await req.loadJSON();
    if (json && json.ok) {
      saveJsonFile(cachePath, json);
      return { data: json, fromCache: false };
    }
  } catch {
    // Lanjut ke cache lokal jika offline / timeout
  }
  const cached = loadJsonFile(cachePath, null);
  if (cached) {
    return { data: cached, fromCache: true };
  }
  return { data: null, fromCache: false };
}

const { data, fromCache } = await fetchWidgetData();
const portalBase = safeText(data && data.portalUrl, DEFAULT_PORTAL);
const lmsUrl = safeText(data && data.lmsUrl, DEFAULT_LMS);
const family = config.widgetFamily || "medium";
const isSmall = family === "small";
const isLarge = family === "large";

let notifCountScheduled = 0;
if (data && !fromCache) {
  notifCountScheduled = await scheduleClassNotifications(data);
}

const widget = new ListWidget();
widget.backgroundColor = bgColor;
widget.setPadding(12, 13, 11, 13);
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
widget.url = portalBase + "/jadwal";

if (!data) {
  const head = widget.addText("JADWAL IF-04");
  head.font = Font.boldSystemFont(11);
  head.textColor = textMuted;
  widget.addSpacer(8);
  const err = widget.addText("Belum ada koneksi ke server if4.web.id.");
  err.font = Font.semiboldSystemFont(13);
  err.textColor = textPrimary;
  widget.addSpacer(4);
  const hint = widget.addText("Ketuk widget ini untuk membuka jadwal di web.");
  hint.font = Font.regularSystemFont(11);
  hint.textColor = textMuted;
} else {
  const st = data.scheduleStatus || {};
  const todayList = Array.isArray(data.todaySchedules) ? data.todaySchedules : [];
  const nextDay = data.nextDaySchedule || null;
  const activeTaskCount = Number(data.activeTaskCount || 0);
  const dayUrl = portalBase + "/jadwal?hari=" + String(data.dayOfWeek || 1);

  // HEADER (klik -> halaman jadwal hari ini)
  const header = widget.addStack();
  header.centerAlignContent();
  header.url = dayUrl;

  const title = header.addText(isSmall ? "IF-04" : "JADWAL IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;

  header.addSpacer();

  const statusTag = fromCache ? "OFFLINE" : safeText(data.dayLabel, "Hari Ini");
  const dayTxt = header.addText(
    isSmall ? statusTag : statusTag + " | " + safeText(data.timeLabel, "")
  );
  dayTxt.font = Font.mediumMonospacedSystemFont(10);
  dayTxt.textColor = fromCache ? amber : textMuted;
  dayTxt.lineLimit = 1;

  widget.addSpacer(6);

  // KARTU UTAMA: Status kelas saat ini / berikutnya / jadwal hari berikutnya
  const heroBox = widget.addStack();
  heroBox.layoutVertically();
  heroBox.url = dayUrl;

  if (st.type === "ongoing" && st.courseName) {
    const badgeRow = heroBox.addStack();
    badgeRow.centerAlignContent();
    addChip(badgeRow, "LIVE | sisa " + String(st.remainingMins || 0) + " mnt", emerald, emeraldBg, dayUrl);
    if (!isSmall && st.room) {
      badgeRow.addSpacer(5);
      addChip(badgeRow, "Ruang " + safeText(st.room), textPrimary, cardMutedBg, dayUrl);
    }
    heroBox.addSpacer(4);

    const course = heroBox.addText(safeText(st.courseName));
    course.font = Font.boldSystemFont(isSmall ? 13 : 15);
    course.textColor = textPrimary;
    course.lineLimit = isSmall ? 2 : 1;

    heroBox.addSpacer(2);
    const roomLine = isSmall
      ? "R: " + safeText(st.room, "-")
      : safeText(st.startTime) + " - " + safeText(st.endTime) + " WIB" +
        (st.lecturerCode ? " | " + safeText(st.lecturerCode) : "");
    const meta = heroBox.addText(roomLine);
    meta.font = isSmall ? Font.semiboldSystemFont(11) : Font.mediumMonospacedSystemFont(10);
    meta.textColor = isSmall ? emerald : textMuted;
    meta.lineLimit = 1;

    if (isSmall) {
      const timeSmall = heroBox.addText(safeText(st.startTime) + " - " + safeText(st.endTime));
      timeSmall.font = Font.mediumMonospacedSystemFont(10);
      timeSmall.textColor = textMuted;
    }
  } else if (st.type === "upcoming" && st.courseName) {
    const badgeRow = heroBox.addStack();
    badgeRow.centerAlignContent();
    addChip(badgeRow, "NEXT | " + String(st.diffMins || 0) + " mnt lagi", amber, amberBg, dayUrl);
    if (!isSmall && st.room) {
      badgeRow.addSpacer(5);
      addChip(badgeRow, "Ruang " + safeText(st.room), textPrimary, cardMutedBg, dayUrl);
    }
    heroBox.addSpacer(4);

    const course = heroBox.addText(safeText(st.courseName));
    course.font = Font.boldSystemFont(isSmall ? 13 : 15);
    course.textColor = textPrimary;
    course.lineLimit = isSmall ? 2 : 1;

    heroBox.addSpacer(2);
    const roomLine = isSmall
      ? "R: " + safeText(st.room, "-")
      : safeText(st.startTime) + " - " + safeText(st.endTime) + " WIB" +
        (st.lecturerCode ? " | " + safeText(st.lecturerCode) : "");
    const meta = heroBox.addText(roomLine);
    meta.font = isSmall ? Font.semiboldSystemFont(11) : Font.mediumMonospacedSystemFont(10);
    meta.textColor = isSmall ? amber : textMuted;
    meta.lineLimit = 1;

    if (isSmall) {
      const timeSmall = heroBox.addText(safeText(st.startTime) + " - " + safeText(st.endTime));
      timeSmall.font = Font.mediumMonospacedSystemFont(10);
      timeSmall.textColor = textMuted;
    }
  } else if (nextDay && nextDay.courseName) {
    const nextUrl = portalBase + "/jadwal?hari=" + String(nextDay.dayOfWeek || 1);
    heroBox.url = nextUrl;

    const badgeLabel =
      nextDay.daysAhead === 1 ? "BESOK | " + safeText(nextDay.dayLabel) : "BERIKUTNYA | " + safeText(nextDay.dayLabel);
    const badgeRow = heroBox.addStack();
    badgeRow.centerAlignContent();
    addChip(badgeRow, isSmall ? safeText(nextDay.dayLabel) : badgeLabel, textPrimary, cardMutedBg, nextUrl);
    if (!isSmall && nextDay.room) {
      badgeRow.addSpacer(5);
      addChip(badgeRow, "Ruang " + safeText(nextDay.room), emerald, emeraldBg, nextUrl);
    }
    heroBox.addSpacer(4);

    const course = heroBox.addText(safeText(nextDay.courseName));
    course.font = Font.boldSystemFont(isSmall ? 13 : 14);
    course.textColor = textPrimary;
    course.lineLimit = isSmall ? 2 : 1;

    heroBox.addSpacer(2);
    const metaText = isSmall
      ? "R: " + safeText(nextDay.room, "-") + " | " + safeText(nextDay.startTime)
      : safeText(nextDay.startTime) + " - " + safeText(nextDay.endTime) + " WIB" +
        (nextDay.lecturerCode ? " | " + safeText(nextDay.lecturerCode) : "");
    const meta = heroBox.addText(metaText);
    meta.font = Font.mediumMonospacedSystemFont(10);
    meta.textColor = isSmall ? emerald : textMuted;
    meta.lineLimit = 1;
  } else {
    const badgeRow = heroBox.addStack();
    addChip(badgeRow, "INFO", textMuted, cardMutedBg, dayUrl);
    heroBox.addSpacer(5);
    const msg = heroBox.addText(safeText(st.message, "Tidak ada jadwal kuliah"));
    msg.font = Font.boldSystemFont(13);
    msg.textColor = textPrimary;
    msg.lineLimit = 2;
  }

  // DAFTAR JADWAL HARI INI (Medium & Large)
  if (!isSmall && todayList.length > 0) {
    widget.addSpacer(6);
    const divider = widget.addStack();
    divider.backgroundColor = borderMuted;
    divider.size = new Size(0, 1);
    widget.addSpacer(5);

    const maxItems = isLarge ? 5 : 2;
    const activeFirst = todayList.filter((s) => !s.isPast);
    const sourceList = activeFirst.length > 0 ? activeFirst : todayList;
    const shown = sourceList.slice(0, maxItems);

    for (let i = 0; i < shown.length; i++) {
      const item = shown[i];
      const line = widget.addStack();
      line.centerAlignContent();
      line.url = portalBase + "/jadwal?hari=" + String(item.dayOfWeek || data.dayOfWeek || 1);

      addDot(line, item.isOngoing ? emerald : item.isPast ? textMuted : amber, 5);
      line.addSpacer(5);

      const tTxt = line.addText(safeText(item.startTime));
      tTxt.font = Font.semiboldMonospacedSystemFont(10);
      tTxt.textColor = item.isOngoing ? emerald : textMuted;

      line.addSpacer(5);
      const mkTxt = line.addText(safeText(item.courseName));
      mkTxt.font = item.isOngoing ? Font.semiboldSystemFont(11) : Font.regularSystemFont(11);
      mkTxt.textColor = item.isPast ? textMuted : textPrimary;
      mkTxt.lineLimit = 1;

      line.addSpacer();
      const rmTxt = line.addText(safeText(item.room, "-"));
      rmTxt.font = Font.semiboldMonospacedSystemFont(10);
      rmTxt.textColor = item.isOngoing ? emerald : textMuted;
      rmTxt.lineLimit = 1;

      if (i < shown.length - 1) {
        widget.addSpacer(3);
      }
    }
  }

  widget.addSpacer();

  // FOOTER AKSI CEPAT (setiap tombol punya URL sendiri di Medium & Large)
  if (!isSmall) {
    const footer = widget.addStack();
    footer.centerAlignContent();

    addChip(
      footer,
      "Tugas (" + String(activeTaskCount) + " aktif)",
      emerald,
      emeraldBg,
      portalBase + "/tugas"
    );
    footer.addSpacer(6);
    addChip(footer, "LMS", textPrimary, cardMutedBg, lmsUrl);

    footer.addSpacer();
    const upd = footer.addText(fromCache ? "Cache" : "Ketuk baris");
    upd.font = Font.mediumMonospacedSystemFont(9);
    upd.textColor = textMuted;
  }
}

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  if (ENABLE_NOTIFICATIONS && data && !fromCache) {
    const alert = new Alert();
    alert.title = "Widget Jadwal IF-04 Siap";
    alert.message =
      notifCountScheduled > 0
        ? String(notifCountScheduled) + " notifikasi pengingat kuliah dijadwalkan (15 menit sebelum mulai)."
        : "Data jadwal & ruangan berhasil dimuat. Tidak ada pengingat baru yang perlu dijadwalkan saat ini.";
    alert.addAction("Lihat Preview Widget");
    await alert.presentAlert();
  }
  await widget.presentMedium();
}
Script.complete();

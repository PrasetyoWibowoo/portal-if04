// Widget Daftar Tugas IF-04 untuk iOS (Scriptable)
// Bebas simbol rusak (100% ASCII), dot status native, tiap tugas bisa diketuk, ada cache & notif!
// Cara pasang:
// 1. Install "Scriptable" gratis di App Store
// 2. Buat script baru (+), tempel seluruh kode ini (hapus kode lama jika update)
// 3. Jalankan sekali di Scriptable untuk aktifkan izin notifikasi & cek preview
// 4. Tambah Widget Scriptable (Medium/Large disarankan) di Home Screen, pilih script ini

const API_URL = "https://if4.web.id/api/widget";
const DEFAULT_PORTAL = "https://if4.web.id";
const DEFAULT_LMS = "https://lms.telkomuniversity.ac.id/";
const ENABLE_NOTIFICATIONS = true;

const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "if04_widget_cache.json");
const notifStatePath = fm.joinPath(fm.documentsDirectory(), "if04_tugas_notif_state.json");

const bgColor = Color.dynamic(new Color("#ffffff"), new Color("#121215"));
const cardMutedBg = Color.dynamic(new Color("#f4f4f5"), new Color("#1c1c21"));
const textPrimary = Color.dynamic(new Color("#09090b"), new Color("#f4f4f5"));
const textMuted = Color.dynamic(new Color("#52525b"), new Color("#a1a1aa"));
const emerald = Color.dynamic(new Color("#047857"), new Color("#34d399"));
const emeraldBg = Color.dynamic(new Color("#d1fae5"), new Color("#064e3b"));
const rose = Color.dynamic(new Color("#be123c"), new Color("#fb7185"));
const roseBg = Color.dynamic(new Color("#ffe4e6"), new Color("#4c0519"));
const amber = Color.dynamic(new Color("#b45309"), new Color("#fbbf24"));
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

async function sendTaskNotifications(data) {
  if (!ENABLE_NOTIFICATIONS) return 0;
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  if (tasks.length === 0) return 0;

  const state = loadJsonFile(notifStatePath, { seenIds: [], urgentSent: [] });
  const seenSet = new Set(Array.isArray(state.seenIds) ? state.seenIds : []);
  const urgentSet = new Set(Array.isArray(state.urgentSent) ? state.urgentSent : []);
  const isFirstRun = seenSet.size === 0;
  const portalBase = safeText(data.portalUrl, DEFAULT_PORTAL);
  let sentCount = 0;

  for (const t of tasks) {
    const id = safeText(t.id, t.title);
    const title = safeText(t.title, "Tugas IF-04");
    const course = safeText(t.courseName, "");
    const deadlineShort = safeText(t.deadlineShort, "");
    const targetUrl = safeText(t.submissionUrl, portalBase + "/tugas");

    if (t.isUrgent && !urgentSet.has(id)) {
      try {
        const n = new Notification();
        n.identifier = "if04-urgent-" + id;
        n.title = "Deadline < 24 jam: " + title;
        n.body = course + " | Batas: " + deadlineShort;
        n.sound = "default";
        n.openURL = targetUrl;
        n.threadIdentifier = "if04-tugas";
        await n.schedule();
        urgentSet.add(id);
        sentCount += 1;
      } catch {
        // Abaikan jika izin notifikasi belum aktif
      }
    } else if (!isFirstRun && !seenSet.has(id)) {
      try {
        const n = new Notification();
        n.identifier = "if04-new-" + id;
        n.title = "Tugas baru IF-04: " + title;
        n.body = course + " | Tenggat: " + deadlineShort;
        n.sound = "default";
        n.openURL = portalBase + "/tugas";
        n.threadIdentifier = "if04-tugas";
        await n.schedule();
        sentCount += 1;
      } catch {
        // Abaikan jika izin notifikasi belum aktif
      }
    }

    seenSet.add(id);
  }

  saveJsonFile(notifStatePath, {
    updatedAt: new Date().toISOString(),
    seenIds: Array.from(seenSet).slice(-120),
    urgentSent: Array.from(urgentSet).slice(-120),
  });
  return sentCount;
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
    // Gunakan cache lokal jika offline / timeout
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

let notifSentNow = 0;
if (data && !fromCache) {
  notifSentNow = await sendTaskNotifications(data);
}

const widget = new ListWidget();
widget.backgroundColor = bgColor;
widget.setPadding(12, 13, 11, 13);
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
widget.url = portalBase + "/tugas";

if (!data) {
  const head = widget.addText("TUGAS IF-04");
  head.font = Font.boldSystemFont(11);
  head.textColor = textMuted;
  widget.addSpacer(8);
  const err = widget.addText("Belum ada koneksi ke server if4.web.id.");
  err.font = Font.semiboldSystemFont(13);
  err.textColor = textPrimary;
  widget.addSpacer(4);
  const hint = widget.addText("Ketuk widget ini untuk membuka daftar tugas.");
  hint.font = Font.regularSystemFont(11);
  hint.textColor = textMuted;
} else {
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const activeCount = Number(data.activeTaskCount || 0);
  const urgentCount = Number(data.urgentTaskCount || 0);

  // HEADER
  const header = widget.addStack();
  header.centerAlignContent();
  header.url = portalBase + "/tugas";

  const title = header.addText("TUGAS IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;
  header.addSpacer();

  if (urgentCount > 0) {
    addChip(
      header,
      isSmall ? String(urgentCount) + " urgent" : String(activeCount) + " aktif | " + String(urgentCount) + " mendesak",
      rose,
      roseBg,
      portalBase + "/tugas"
    );
  } else {
    addChip(
      header,
      activeCount > 0 ? String(activeCount) + " aktif" : "Selesai",
      emerald,
      emeraldBg,
      portalBase + "/tugas"
    );
  }

  widget.addSpacer(6);

  if (tasks.length === 0) {
    const emptyBox = widget.addStack();
    emptyBox.layoutVertically();
    emptyBox.url = portalBase + "/tugas";

    const emptyTitle = emptyBox.addText("Semua tugas selesai!");
    emptyTitle.font = Font.boldSystemFont(14);
    emptyTitle.textColor = emerald;
    emptyBox.addSpacer(2);
    const emptySub = emptyBox.addText("Belum ada tugas aktif saat ini.");
    emptySub.font = Font.regularSystemFont(11);
    emptySub.textColor = textMuted;
  } else {
    const maxItems = isLarge ? 6 : isSmall ? 2 : 3;
    const shown = tasks.slice(0, maxItems);

    for (let i = 0; i < shown.length; i++) {
      const t = shown[i];
      const dotColor =
        t.isOverdue || t.isUrgent
          ? rose
          : t.urgencyLevel === "soon"
          ? amber
          : emerald;

      const row = widget.addStack();
      row.layoutVertically();
      // Ketuk baris tugas langsung membuka link pengumpulan (LMS) atau halaman tugas
      row.url = safeText(t.submissionUrl, portalBase + "/tugas");

      const topRow = row.addStack();
      topRow.centerAlignContent();
      addDot(topRow, dotColor, 6);
      topRow.addSpacer(6);

      const tTitle = topRow.addText(safeText(t.title, "Tugas"));
      tTitle.font = Font.semiboldSystemFont(12);
      tTitle.textColor = textPrimary;
      tTitle.lineLimit = 1;

      const metaRow = row.addStack();
      metaRow.addSpacer(12);
      const metaText = isSmall
        ? safeText(t.urgencyLabel)
        : safeText(t.courseName) + " | " + safeText(t.urgencyLabel) + " (" + safeText(t.deadlineShort) + ")";
      const meta = metaRow.addText(metaText);
      meta.font = Font.regularSystemFont(10);
      meta.textColor = t.isOverdue || t.isUrgent ? rose : textMuted;
      meta.lineLimit = 1;

      if (i < shown.length - 1) {
        widget.addSpacer(4);
        if (!isSmall) {
          const sep = widget.addStack();
          sep.backgroundColor = borderMuted;
          sep.size = new Size(0, 1);
          widget.addSpacer(4);
        }
      }
    }
  }

  widget.addSpacer();

  // FOOTER AKSI CEPAT (setiap tombol punya URL sendiri di Medium & Large)
  if (!isSmall) {
    const footer = widget.addStack();
    footer.centerAlignContent();

    addChip(footer, "Jadwal", textPrimary, cardMutedBg, portalBase + "/jadwal");
    footer.addSpacer(6);
    addChip(footer, "Buka LMS", emerald, emeraldBg, lmsUrl);

    footer.addSpacer();
    const upd = footer.addText(
      (fromCache ? "Cache " : "Update ") + safeText(data.timeLabel, "")
    );
    upd.font = Font.mediumMonospacedSystemFont(9);
    upd.textColor = fromCache ? amber : textMuted;
  }
}

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  if (ENABLE_NOTIFICATIONS && data && !fromCache) {
    const alert = new Alert();
    alert.title = "Widget Tugas IF-04 Siap";
    alert.message =
      notifSentNow > 0
        ? String(notifSentNow) + " notifikasi tugas dikirim."
        : "Daftar tugas terbaru berhasil dimuat. Tidak ada tugas baru/mendesak baru.";
    alert.addAction("Lihat Preview Widget");
    await alert.presentAlert();
  }
  await widget.presentMedium();
}
Script.complete();

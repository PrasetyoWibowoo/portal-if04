// Widget Jadwal IF-04 untuk iOS (Aplikasi Scriptable)
// Cara pasang:
// 1. Install "Scriptable" gratis di App Store
// 2. Buat script baru (+), tempel seluruh kode ini
// 3. Tambah Widget Scriptable di Home Screen, pilih script ini

const API_URL = "https://if4.web.id/api/widget";
const TARGET_URL = "https://if4.web.id/jadwal";

const bgColor = Color.dynamic(new Color("#ffffff"), new Color("#121215"));
const textPrimary = Color.dynamic(new Color("#09090b"), new Color("#f4f4f5"));
const textMuted = Color.dynamic(new Color("#52525b"), new Color("#a1a1aa"));
const emerald = Color.dynamic(new Color("#047857"), new Color("#34d399"));
const amber = Color.dynamic(new Color("#b45309"), new Color("#fbbf24"));
const chipBg = Color.dynamic(new Color("#f4f4f5"), new Color("#27272a"));

async function fetchWidgetData() {
  const req = new Request(API_URL);
  req.timeoutInterval = 10;
  return await req.loadJSON();
}

function addChip(parent, label, color, bg) {
  const box = parent.addStack();
  box.backgroundColor = bg;
  box.cornerRadius = 5;
  box.setPadding(2, 6, 2, 6);
  const txt = box.addText(label);
  txt.font = Font.semiboldSystemFont(10);
  txt.textColor = color;
}

const widget = new ListWidget();
widget.backgroundColor = bgColor;
widget.setPadding(12, 14, 12, 14);
widget.url = TARGET_URL;

try {
  const data = await fetchWidgetData();
  const st = data.scheduleStatus || {};
  const todayList = Array.isArray(data.todaySchedules) ? data.todaySchedules : [];
  const isMediumOrLarge = config.widgetFamily === "medium" || config.widgetFamily === "large";

  // Header
  const header = widget.addStack();
  header.centerAlignContent();
  const title = header.addText("JADWAL IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;
  header.addSpacer();
  const dayText = header.addText(`${data.dayLabel || "Hari Ini"} • ${data.timeLabel || ""}`);
  dayText.font = Font.mediumMonospacedSystemFont(10);
  dayText.textColor = textMuted;

  widget.addSpacer(6);

  // Status utama (Berlangsung / Berikutnya / Selesai)
  if (st.type === "ongoing" && st.courseName) {
    const rowBadge = widget.addStack();
    addChip(
      rowBadge,
      `BERLANGSUNG • sisa ${st.remainingMins} mnt`,
      emerald,
      Color.dynamic(new Color("#d1fae5"), new Color("#064e3b"))
    );
    widget.addSpacer(5);

    const course = widget.addText(st.courseName);
    course.font = Font.boldSystemFont(isMediumOrLarge ? 15 : 14);
    course.textColor = textPrimary;
    course.lineLimit = 2;

    widget.addSpacer(3);
    const room = widget.addText(`Ruang: ${st.room || "-"}`);
    room.font = Font.semiboldSystemFont(12);
    room.textColor = emerald;
    room.lineLimit = 1;

    const jam = widget.addText(`${st.startTime} - ${st.endTime} WIB`);
    jam.font = Font.mediumMonospacedSystemFont(11);
    jam.textColor = textMuted;
  } else if (st.type === "upcoming" && st.courseName) {
    const rowBadge = widget.addStack();
    addChip(
      rowBadge,
      `BERIKUTNYA • ${st.diffMins} mnt lagi`,
      amber,
      Color.dynamic(new Color("#fef3c7"), new Color("#451a03"))
    );
    widget.addSpacer(5);

    const course = widget.addText(st.courseName);
    course.font = Font.boldSystemFont(isMediumOrLarge ? 15 : 14);
    course.textColor = textPrimary;
    course.lineLimit = 2;

    widget.addSpacer(3);
    const room = widget.addText(`Ruang: ${st.room || "-"}`);
    room.font = Font.semiboldSystemFont(12);
    room.textColor = amber;
    room.lineLimit = 1;

    const jam = widget.addText(`${st.startTime} - ${st.endTime} WIB`);
    jam.font = Font.mediumMonospacedSystemFont(11);
    jam.textColor = textMuted;
  } else {
    const rowBadge = widget.addStack();
    addChip(rowBadge, "INFO HARI INI", textMuted, chipBg);
    widget.addSpacer(6);

    const msg = widget.addText(st.message || "Tidak ada kelas aktif saat ini");
    msg.font = Font.boldSystemFont(14);
    msg.textColor = textPrimary;
    msg.lineLimit = 2;
  }

  // Daftar sisa jadwal hari ini pada ukuran Medium / Large
  if (isMediumOrLarge && todayList.length > 0) {
    widget.addSpacer(8);
    const maxItems = config.widgetFamily === "large" ? 5 : 2;
    const shown = todayList.slice(0, maxItems);
    for (const item of shown) {
      const line = widget.addStack();
      line.centerAlignContent();
      const timeTxt = line.addText(item.startTime);
      timeTxt.font = Font.semiboldMonospacedSystemFont(10);
      timeTxt.textColor = item.isOngoing ? emerald : textMuted;

      line.addSpacer(6);
      const mkTxt = line.addText(`${item.courseName} (${item.room})`);
      mkTxt.font = item.isOngoing ? Font.semiboldSystemFont(11) : Font.regularSystemFont(11);
      mkTxt.textColor = item.isPast ? textMuted : textPrimary;
      mkTxt.lineLimit = 1;
    }
  }

  widget.addSpacer();
} catch {
  const title = widget.addText("JADWAL IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;
  widget.addSpacer(6);
  const errTxt = widget.addText("Gagal memuat jadwal. Ketuk untuk buka web.");
  errTxt.font = Font.mediumSystemFont(12);
  errTxt.textColor = textPrimary;
}

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentMedium();
}
Script.complete();

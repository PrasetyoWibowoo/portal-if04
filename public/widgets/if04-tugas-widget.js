// Widget Daftar Tugas IF-04 untuk iOS (Aplikasi Scriptable)
// Cara pasang:
// 1. Install "Scriptable" gratis di App Store
// 2. Buat script baru (+), tempel seluruh kode ini
// 3. Tambah Widget Scriptable di Home Screen, pilih script ini

const API_URL = "https://if4.web.id/api/widget";
const TARGET_URL = "https://if4.web.id/tugas";

const bgColor = Color.dynamic(new Color("#ffffff"), new Color("#121215"));
const textPrimary = Color.dynamic(new Color("#09090b"), new Color("#f4f4f5"));
const textMuted = Color.dynamic(new Color("#52525b"), new Color("#a1a1aa"));
const emerald = Color.dynamic(new Color("#047857"), new Color("#34d399"));
const rose = Color.dynamic(new Color("#be123c"), new Color("#fb7185"));
const amber = Color.dynamic(new Color("#b45309"), new Color("#fbbf24"));

async function fetchWidgetData() {
  const req = new Request(API_URL);
  req.timeoutInterval = 10;
  return await req.loadJSON();
}

const widget = new ListWidget();
widget.backgroundColor = bgColor;
widget.setPadding(12, 14, 12, 14);
widget.url = TARGET_URL;

try {
  const data = await fetchWidgetData();
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const activeCount = Number(data.activeTaskCount || 0);
  const urgentCount = Number(data.urgentTaskCount || 0);

  // Header
  const header = widget.addStack();
  header.centerAlignContent();
  const title = header.addText("TUGAS IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;
  header.addSpacer();

  const countBadge = header.addText(
    urgentCount > 0 ? `${activeCount} aktif (${urgentCount} mendesak)` : `${activeCount} aktif`
  );
  countBadge.font = Font.semiboldMonospacedSystemFont(10);
  countBadge.textColor = urgentCount > 0 ? rose : emerald;

  widget.addSpacer(6);

  if (tasks.length === 0) {
    const emptyTitle = widget.addText("Semua tugas selesai!");
    emptyTitle.font = Font.boldSystemFont(14);
    emptyTitle.textColor = emerald;
    widget.addSpacer(2);
    const emptySub = widget.addText("Belum ada tugas aktif saat ini.");
    emptySub.font = Font.regularSystemFont(11);
    emptySub.textColor = textMuted;
  } else {
    const maxItems =
      config.widgetFamily === "large" ? 6 : config.widgetFamily === "medium" ? 3 : 2;
    const shown = tasks.slice(0, maxItems);

    for (let i = 0; i < shown.length; i++) {
      const t = shown[i];
      const itemStack = widget.addStack();
      itemStack.layoutVertically();

      const topRow = itemStack.addStack();
      topRow.centerAlignContent();

      const dot = topRow.addText("●");
      dot.font = Font.systemFont(9);
      dot.textColor =
        t.isOverdue || t.isUrgent
          ? rose
          : t.urgencyLevel === "soon"
          ? amber
          : emerald;

      topRow.addSpacer(5);
      const tTitle = topRow.addText(t.title);
      tTitle.font = Font.semiboldSystemFont(12);
      tTitle.textColor = textPrimary;
      tTitle.lineLimit = 1;

      const meta = itemStack.addText(`   ${t.courseName} • ${t.urgencyLabel}`);
      meta.font = Font.regularSystemFont(10);
      meta.textColor = t.isOverdue || t.isUrgent ? rose : textMuted;
      meta.lineLimit = 1;

      if (i < shown.length - 1) {
        widget.addSpacer(5);
      }
    }
  }

  widget.addSpacer();
  const foot = widget.addText(`Diperbarui ${data.timeLabel || ""} • Ketuk untuk buka`);
  foot.font = Font.mediumMonospacedSystemFont(9);
  foot.textColor = textMuted;
} catch {
  const title = widget.addText("TUGAS IF-04");
  title.font = Font.boldSystemFont(11);
  title.textColor = textMuted;
  widget.addSpacer(6);
  const errTxt = widget.addText("Gagal memuat tugas. Ketuk untuk buka web.");
  errTxt.font = Font.mediumSystemFont(12);
  errTxt.textColor = textPrimary;
}

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentMedium();
}
Script.complete();

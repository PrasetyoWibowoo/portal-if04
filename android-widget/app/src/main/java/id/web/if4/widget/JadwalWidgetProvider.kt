package id.web.if4.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import androidx.core.content.ContextCompat

class JadwalWidgetProvider : AppWidgetProvider() {

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        WidgetSyncWorker.schedulePeriodicSync(context)
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        WidgetSyncWorker.schedulePeriodicSync(context)
        val cached = WidgetRepository.loadCached(context)
        for (appWidgetId in appWidgetIds) {
            renderWidget(context, appWidgetManager, appWidgetId, cached)
        }
        WidgetSyncWorker.enqueueImmediateSync(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == WidgetSyncWorker.ACTION_REFRESH_WIDGETS) {
            WidgetSyncWorker.enqueueImmediateSync(context)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context, payload: WidgetPayload?) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, JadwalWidgetProvider::class.java)
            )
            for (id in ids) {
                renderWidget(context, manager, id, payload)
            }
        }

        private fun renderWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int,
            payload: WidgetPayload?
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_jadwal)
            val portalBase = payload?.portalUrl ?: WidgetRepository.DEFAULT_PORTAL_URL

            val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("$portalBase/jadwal"))
            val openPending = PendingIntent.getActivity(
                context,
                1001,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetJadwalRoot, openPending)

            val refreshIntent = Intent(context, JadwalWidgetProvider::class.java).apply {
                action = WidgetSyncWorker.ACTION_REFRESH_WIDGETS
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                1002,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.btnJadwalRefresh, refreshPending)

            if (payload == null) {
                views.setTextViewText(R.id.tvJadwalDay, "Hari Ini")
                views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_neutral)
                views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.text_muted))
                views.setTextViewText(R.id.tvJadwalBadge, "MENUNGGU DATA")
                views.setTextViewText(R.id.tvJadwalCourse, "Menunggu koneksi internet...")
                views.setTextViewText(R.id.tvJadwalRoom, "Ruang: -")
                views.setTextViewText(R.id.tvJadwalTime, "Ketuk ikon refresh di kanan atas")
                views.setViewVisibility(R.id.tvJadwalExtra, View.GONE)
                views.setTextViewText(R.id.tvJadwalUpdated, "Belum tersinkron")
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            views.setTextViewText(R.id.tvJadwalDay, payload.dayLabel)
            val st = payload.scheduleStatus

            when (st.type) {
                "ongoing" -> {
                    val mins = st.remainingMins ?: 0
                    views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_emerald)
                    views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                    views.setTextViewText(R.id.tvJadwalBadge, "BERLANGSUNG • sisa $mins mnt")
                    views.setTextViewText(R.id.tvJadwalCourse, st.courseName ?: "-")
                    views.setTextColor(R.id.tvJadwalRoom, ContextCompat.getColor(context, R.color.accent_emerald))
                    views.setTextViewText(R.id.tvJadwalRoom, "Ruang: ${st.room ?: "-"}")
                    views.setTextViewText(R.id.tvJadwalTime, "${st.startTime ?: ""} - ${st.endTime ?: ""} WIB")
                }
                "upcoming" -> {
                    val mins = st.diffMins ?: 0
                    views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_amber)
                    views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.amber_text))
                    views.setTextViewText(R.id.tvJadwalBadge, "BERIKUTNYA • $mins mnt lagi")
                    views.setTextViewText(R.id.tvJadwalCourse, st.courseName ?: "-")
                    views.setTextColor(R.id.tvJadwalRoom, ContextCompat.getColor(context, R.color.amber_text))
                    views.setTextViewText(R.id.tvJadwalRoom, "Ruang: ${st.room ?: "-"}")
                    views.setTextViewText(R.id.tvJadwalTime, "${st.startTime ?: ""} - ${st.endTime ?: ""} WIB")
                }
                else -> {
                    views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_neutral)
                    views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.text_muted))
                    views.setTextViewText(
                        R.id.tvJadwalBadge,
                        if (st.type == "done") "SELESAI" else "TIDAK ADA KULIAH"
                    )
                    views.setTextViewText(
                        R.id.tvJadwalCourse,
                        st.message ?: "Tidak ada kelas aktif hari ini"
                    )
                    views.setTextColor(R.id.tvJadwalRoom, ContextCompat.getColor(context, R.color.text_muted))
                    views.setTextViewText(R.id.tvJadwalRoom, "Ruang: -")
                    views.setTextViewText(R.id.tvJadwalTime, "Ketuk untuk melihat jadwal mingguan")
                }
            }

            val upcomingAfter = payload.todaySchedules.filter { !it.isPast && !it.isOngoing }
            if (st.type == "ongoing" && upcomingAfter.isNotEmpty()) {
                val nextItem = upcomingAfter.first()
                views.setViewVisibility(R.id.tvJadwalExtra, View.VISIBLE)
                views.setTextViewText(
                    R.id.tvJadwalExtra,
                    "Berikutnya: ${nextItem.startTime} · ${nextItem.courseName} (${nextItem.room})"
                )
            } else {
                views.setViewVisibility(R.id.tvJadwalExtra, View.GONE)
            }

            views.setTextViewText(
                R.id.tvJadwalUpdated,
                "Diperbarui ${payload.timeLabel} · Ketuk untuk buka"
            )
            manager.updateAppWidget(appWidgetId, views)
        }
    }
}

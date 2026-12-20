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
            showRefreshingStatus(context)
            WidgetSyncWorker.enqueueImmediateSync(context)
        }
    }

    companion object {
        private fun openUrlPendingIntent(context: Context, requestCode: Int, url: String): PendingIntent {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            return PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun showRefreshingStatus(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, JadwalWidgetProvider::class.java)
            )
            for (id in ids) {
                val views = RemoteViews(context.packageName, R.layout.widget_jadwal)
                views.setTextViewText(R.id.tvJadwalUpdated, "Memperbarui...")
                manager.partiallyUpdateAppWidget(id, views)
            }
        }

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
            val lmsUrl = payload?.lmsUrl ?: WidgetRepository.DEFAULT_LMS_URL
            val todayDay = payload?.dayOfWeek ?: 1

            views.setOnClickPendingIntent(
                R.id.widgetJadwalRoot,
                openUrlPendingIntent(context, 1001, "$portalBase/jadwal?hari=$todayDay")
            )
            views.setOnClickPendingIntent(
                R.id.btnJadwalToTasks,
                openUrlPendingIntent(context, 1003, "$portalBase/tugas")
            )
            views.setOnClickPendingIntent(
                R.id.btnJadwalToLms,
                openUrlPendingIntent(context, 1004, lmsUrl)
            )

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
                views.setViewVisibility(R.id.tvJadwalRoomBadge, View.GONE)
                views.setTextViewText(R.id.tvJadwalCourse, "Menunggu koneksi internet...")
                views.setTextViewText(R.id.tvJadwalTime, "Ketuk ikon refresh di kanan atas")
                views.setViewVisibility(R.id.tvJadwalExtra, View.GONE)
                views.setTextViewText(R.id.btnJadwalToTasks, "Tugas")
                views.setTextViewText(R.id.tvJadwalUpdated, "Belum sinkron")
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            views.setTextViewText(R.id.tvJadwalDay, payload.dayLabel)
            views.setTextViewText(
                R.id.btnJadwalToTasks,
                if (payload.activeTaskCount > 0) "Tugas (${payload.activeTaskCount})" else "Tugas"
            )

            val st = payload.scheduleStatus
            val nextDay = payload.nextDaySchedule

            when (st.type) {
                "ongoing" -> {
                    val mins = st.remainingMins ?: 0
                    val lec = if (!st.lecturerCode.isNullOrEmpty()) " | ${st.lecturerCode}" else ""
                    views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_emerald)
                    views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                    views.setTextViewText(R.id.tvJadwalBadge, "LIVE | sisa $mins mnt")
                    views.setViewVisibility(R.id.tvJadwalRoomBadge, View.VISIBLE)
                    views.setInt(R.id.tvJadwalRoomBadge, "setBackgroundResource", R.drawable.badge_emerald)
                    views.setTextColor(R.id.tvJadwalRoomBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                    views.setTextViewText(R.id.tvJadwalRoomBadge, "R: ${st.room ?: "-"}")
                    views.setTextViewText(R.id.tvJadwalCourse, st.courseName ?: "-")
                    views.setTextViewText(R.id.tvJadwalTime, "${st.startTime ?: ""} - ${st.endTime ?: ""} WIB$lec")
                }
                "upcoming" -> {
                    val mins = st.diffMins ?: 0
                    val lec = if (!st.lecturerCode.isNullOrEmpty()) " | ${st.lecturerCode}" else ""
                    views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_amber)
                    views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.amber_text))
                    views.setTextViewText(R.id.tvJadwalBadge, "NEXT | $mins mnt lagi")
                    views.setViewVisibility(R.id.tvJadwalRoomBadge, View.VISIBLE)
                    views.setInt(R.id.tvJadwalRoomBadge, "setBackgroundResource", R.drawable.badge_amber)
                    views.setTextColor(R.id.tvJadwalRoomBadge, ContextCompat.getColor(context, R.color.amber_text))
                    views.setTextViewText(R.id.tvJadwalRoomBadge, "R: ${st.room ?: "-"}")
                    views.setTextViewText(R.id.tvJadwalCourse, st.courseName ?: "-")
                    views.setTextViewText(R.id.tvJadwalTime, "${st.startTime ?: ""} - ${st.endTime ?: ""} WIB$lec")
                }
                else -> {
                    if (nextDay != null && nextDay.courseName.isNotEmpty()) {
                        val lec = if (!nextDay.lecturerCode.isNullOrEmpty()) " | ${nextDay.lecturerCode}" else ""
                        val dayTag = if (nextDay.daysAhead == 1) "BESOK | ${nextDay.dayLabel}" else "NEXT | ${nextDay.dayLabel}"
                        views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_neutral)
                        views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.text_primary))
                        views.setTextViewText(R.id.tvJadwalBadge, dayTag)
                        views.setViewVisibility(R.id.tvJadwalRoomBadge, View.VISIBLE)
                        views.setInt(R.id.tvJadwalRoomBadge, "setBackgroundResource", R.drawable.badge_emerald)
                        views.setTextColor(R.id.tvJadwalRoomBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                        views.setTextViewText(R.id.tvJadwalRoomBadge, "R: ${nextDay.room}")
                        views.setTextViewText(R.id.tvJadwalCourse, nextDay.courseName)
                        views.setTextViewText(R.id.tvJadwalTime, "${nextDay.startTime} - ${nextDay.endTime} WIB$lec")
                        views.setOnClickPendingIntent(
                            R.id.widgetJadwalRoot,
                            openUrlPendingIntent(context, 1001, "$portalBase/jadwal?hari=${nextDay.dayOfWeek}")
                        )
                    } else {
                        views.setInt(R.id.tvJadwalBadge, "setBackgroundResource", R.drawable.badge_neutral)
                        views.setTextColor(R.id.tvJadwalBadge, ContextCompat.getColor(context, R.color.text_muted))
                        views.setTextViewText(
                            R.id.tvJadwalBadge,
                            if (st.type == "done") "SELESAI" else "LIBUR"
                        )
                        views.setViewVisibility(R.id.tvJadwalRoomBadge, View.GONE)
                        views.setTextViewText(
                            R.id.tvJadwalCourse,
                            st.message ?: "Tidak ada kelas aktif hari ini"
                        )
                        views.setTextViewText(R.id.tvJadwalTime, "Ketuk untuk melihat jadwal mingguan")
                    }
                }
            }

            val upcomingAfterToday = payload.todaySchedules.filter { !it.isPast && !it.isOngoing }
            if (st.type == "ongoing" && upcomingAfterToday.isNotEmpty()) {
                val nextItem = upcomingAfterToday.first()
                views.setViewVisibility(R.id.tvJadwalExtra, View.VISIBLE)
                views.setTextViewText(
                    R.id.tvJadwalExtra,
                    "Berikutnya: ${nextItem.startTime} | ${nextItem.courseName} (${nextItem.room})"
                )
                views.setOnClickPendingIntent(
                    R.id.tvJadwalExtra,
                    openUrlPendingIntent(context, 1005, "$portalBase/jadwal?hari=${nextItem.dayOfWeek}")
                )
            } else if (st.type == "upcoming" && upcomingAfterToday.size > 1) {
                val secondItem = upcomingAfterToday[1]
                views.setViewVisibility(R.id.tvJadwalExtra, View.VISIBLE)
                views.setTextViewText(
                    R.id.tvJadwalExtra,
                    "Lanjut: ${secondItem.startTime} | ${secondItem.courseName} (${secondItem.room})"
                )
                views.setOnClickPendingIntent(
                    R.id.tvJadwalExtra,
                    openUrlPendingIntent(context, 1005, "$portalBase/jadwal?hari=${secondItem.dayOfWeek}")
                )
            } else {
                views.setViewVisibility(R.id.tvJadwalExtra, View.GONE)
            }

            views.setTextViewText(R.id.tvJadwalUpdated, payload.timeLabel)
            manager.updateAppWidget(appWidgetId, views)
        }
    }
}

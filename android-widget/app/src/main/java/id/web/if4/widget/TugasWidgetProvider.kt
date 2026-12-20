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

class TugasWidgetProvider : AppWidgetProvider() {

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
        private data class TaskRowIds(
            val rowId: Int,
            val dotId: Int,
            val titleId: Int,
            val metaId: Int
        )

        private val TASK_ROWS = listOf(
            TaskRowIds(R.id.rowTask1, R.id.ivTask1Dot, R.id.tvTask1Title, R.id.tvTask1Meta),
            TaskRowIds(R.id.rowTask2, R.id.ivTask2Dot, R.id.tvTask2Title, R.id.tvTask2Meta),
            TaskRowIds(R.id.rowTask3, R.id.ivTask3Dot, R.id.tvTask3Title, R.id.tvTask3Meta),
            TaskRowIds(R.id.rowTask4, R.id.ivTask4Dot, R.id.tvTask4Title, R.id.tvTask4Meta)
        )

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
                ComponentName(context, TugasWidgetProvider::class.java)
            )
            for (id in ids) {
                val views = RemoteViews(context.packageName, R.layout.widget_tugas)
                views.setTextViewText(R.id.tvTugasUpdated, "Memperbarui...")
                manager.partiallyUpdateAppWidget(id, views)
            }
        }

        fun updateAllWidgets(context: Context, payload: WidgetPayload?) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, TugasWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_tugas)
            val portalBase = payload?.portalUrl ?: WidgetRepository.DEFAULT_PORTAL_URL
            val lmsUrl = payload?.lmsUrl ?: WidgetRepository.DEFAULT_LMS_URL

            views.setOnClickPendingIntent(
                R.id.widgetTugasRoot,
                openUrlPendingIntent(context, 2001, "$portalBase/tugas")
            )
            views.setOnClickPendingIntent(
                R.id.btnTugasToJadwal,
                openUrlPendingIntent(context, 2003, "$portalBase/jadwal")
            )
            views.setOnClickPendingIntent(
                R.id.btnTugasToLms,
                openUrlPendingIntent(context, 2004, lmsUrl)
            )

            val refreshIntent = Intent(context, TugasWidgetProvider::class.java).apply {
                action = WidgetSyncWorker.ACTION_REFRESH_WIDGETS
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                2002,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.btnTugasRefresh, refreshPending)

            if (payload == null) {
                views.setInt(R.id.tvTugasCountBadge, "setBackgroundResource", R.drawable.badge_neutral)
                views.setTextColor(R.id.tvTugasCountBadge, ContextCompat.getColor(context, R.color.text_muted))
                views.setTextViewText(R.id.tvTugasCountBadge, "Menunggu")
                views.setViewVisibility(R.id.tvTugasEmpty, View.VISIBLE)
                views.setTextViewText(R.id.tvTugasEmpty, "Menunggu koneksi internet...")
                for (row in TASK_ROWS) {
                    views.setViewVisibility(row.rowId, View.GONE)
                }
                views.setTextViewText(R.id.tvTugasUpdated, "Belum sinkron")
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            if (payload.urgentTaskCount > 0) {
                views.setInt(R.id.tvTugasCountBadge, "setBackgroundResource", R.drawable.badge_rose)
                views.setTextColor(R.id.tvTugasCountBadge, ContextCompat.getColor(context, R.color.rose_text))
                views.setTextViewText(
                    R.id.tvTugasCountBadge,
                    "${payload.activeTaskCount} aktif | ${payload.urgentTaskCount} mendesak"
                )
            } else if (payload.activeTaskCount > 0) {
                views.setInt(R.id.tvTugasCountBadge, "setBackgroundResource", R.drawable.badge_emerald)
                views.setTextColor(R.id.tvTugasCountBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                views.setTextViewText(R.id.tvTugasCountBadge, "${payload.activeTaskCount} aktif")
            } else {
                views.setInt(R.id.tvTugasCountBadge, "setBackgroundResource", R.drawable.badge_emerald)
                views.setTextColor(R.id.tvTugasCountBadge, ContextCompat.getColor(context, R.color.accent_emerald))
                views.setTextViewText(R.id.tvTugasCountBadge, "Selesai")
            }

            if (payload.tasks.isEmpty()) {
                views.setViewVisibility(R.id.tvTugasEmpty, View.VISIBLE)
                views.setTextViewText(R.id.tvTugasEmpty, "Semua tugas selesai!")
                for (row in TASK_ROWS) {
                    views.setViewVisibility(row.rowId, View.GONE)
                }
            } else {
                views.setViewVisibility(R.id.tvTugasEmpty, View.GONE)
                for (idx in TASK_ROWS.indices) {
                    val row = TASK_ROWS[idx]
                    val task = payload.tasks.getOrNull(idx)
                    if (task == null) {
                        views.setViewVisibility(row.rowId, View.GONE)
                    } else {
                        views.setViewVisibility(row.rowId, View.VISIBLE)
                        views.setTextViewText(row.titleId, task.title)
                        views.setTextViewText(
                            row.metaId,
                            "${task.courseName} | ${task.urgencyLabel} (${task.deadlineShort})"
                        )
                        val (dotDrawable, metaColor) = when {
                            task.isOverdue || task.isUrgent -> Pair(R.drawable.dot_rose, R.color.rose_text)
                            task.urgencyLevel == "soon" -> Pair(R.drawable.dot_amber, R.color.amber_text)
                            else -> Pair(R.drawable.dot_emerald, R.color.text_muted)
                        }
                        views.setImageViewResource(row.dotId, dotDrawable)
                        views.setTextColor(row.metaId, ContextCompat.getColor(context, metaColor))
                        views.setOnClickPendingIntent(
                            row.rowId,
                            openUrlPendingIntent(context, 2100 + idx, task.submissionUrl)
                        )
                    }
                }
            }

            views.setTextViewText(R.id.tvTugasUpdated, payload.timeLabel)
            manager.updateAppWidget(appWidgetId, views)
        }
    }
}

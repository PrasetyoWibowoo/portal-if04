package id.web.if4.widget

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

object WidgetNotificationHelper {
    const val CHANNEL_JADWAL = "if04_jadwal_alerts"
    const val CHANNEL_TUGAS = "if04_tugas_alerts"
    private const val PREFS_NAME = "if4_notif_prefs"
    private const val KEY_ENABLED = "notifications_enabled"
    private const val KEY_SENT_EVENTS = "sent_event_ids"
    private const val KEY_SEEN_TASKS = "seen_task_ids"

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val jadwalChannel = NotificationChannel(
            CHANNEL_JADWAL,
            "Pengingat Jadwal IF-04",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Notifikasi sebelum kuliah dimulai beserta ruang kelas."
        }

        val tugasChannel = NotificationChannel(
            CHANNEL_TUGAS,
            "Pengingat Tugas IF-04",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Notifikasi tugas baru dan deadline kurang dari 24 jam."
        }

        manager.createNotificationChannel(jadwalChannel)
        manager.createNotificationChannel(tugasChannel)
    }

    fun isEnabled(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean(KEY_ENABLED, true)
    }

    fun setEnabled(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_ENABLED, enabled)
            .apply()
    }

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun processNotifications(context: Context, payload: WidgetPayload) {
        if (!isEnabled(context) || !hasNotificationPermission(context)) return
        ensureChannels(context)

        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val sentSet = (prefs.getStringSet(KEY_SENT_EVENTS, emptySet()) ?: emptySet()).toMutableSet()
        val seenTasks = (prefs.getStringSet(KEY_SEEN_TASKS, emptySet()) ?: emptySet()).toMutableSet()
        val isFirstRun = seenTasks.isEmpty()

        val dateKey = payload.dateKey.ifEmpty { "today" }

        // 1. Notifikasi kelas yang akan dimulai <= 30 menit lagi
        for (s in payload.todaySchedules) {
            val mins = s.minsUntilStart ?: continue
            if (mins in 1..30) {
                val eventKey = "class:$dateKey:${s.id}"
                if (!sentSet.contains(eventKey)) {
                    val lec = if (!s.lecturerCode.isNullOrEmpty()) " [${s.lecturerCode}]" else ""
                    sendNotification(
                        context = context,
                        channelId = CHANNEL_JADWAL,
                        notificationId = eventKey.hashCode(),
                        title = "$mins mnt lagi: ${s.courseName}$lec",
                        body = "Ruang: ${s.room} | ${s.startTime} - ${s.endTime} WIB",
                        targetUrl = "${payload.portalUrl}/jadwal?hari=${s.dayOfWeek}"
                    )
                    sentSet.add(eventKey)
                }
            }
        }

        // 2. Notifikasi tugas mendesak (< 24 jam) & tugas baru
        for (t in payload.tasks) {
            val urgentKey = "urgent:${t.id}"
            val newKey = "new:${t.id}"
            if (t.isUrgent && !sentSet.contains(urgentKey)) {
                sendNotification(
                    context = context,
                    channelId = CHANNEL_TUGAS,
                    notificationId = urgentKey.hashCode(),
                    title = "Deadline < 24 jam: ${t.title}",
                    body = "${t.courseName} | ${t.urgencyLabel} (${t.deadlineShort})",
                    targetUrl = t.submissionUrl
                )
                sentSet.add(urgentKey)
            } else if (!isFirstRun && !seenTasks.contains(t.id) && !sentSet.contains(newKey)) {
                sendNotification(
                    context = context,
                    channelId = CHANNEL_TUGAS,
                    notificationId = newKey.hashCode(),
                    title = "Tugas baru: ${t.title}",
                    body = "${t.courseName} | Tenggat: ${t.deadlineShort}",
                    targetUrl = "${payload.portalUrl}/tugas"
                )
                sentSet.add(newKey)
            }
            seenTasks.add(t.id)
        }

        prefs.edit()
            .putStringSet(KEY_SENT_EVENTS, sentSet.toList().takeLast(120).toSet())
            .putStringSet(KEY_SEEN_TASKS, seenTasks.toList().takeLast(120).toSet())
            .apply()
    }

    fun sendTestNotification(context: Context, payload: WidgetPayload?) {
        if (!hasNotificationPermission(context)) return
        ensureChannels(context)
        val roomInfo = payload?.scheduleStatus?.room
            ?: payload?.nextDaySchedule?.room
            ?: "IOT-202"
        val courseInfo = payload?.scheduleStatus?.courseName
            ?: payload?.nextDaySchedule?.courseName
            ?: "Portal IF-04"
        sendNotification(
            context = context,
            channelId = CHANNEL_JADWAL,
            notificationId = 9004,
            title = "Tes Notifikasi Widget IF-04",
            body = "Notifikasi aktif. Contoh ruang: $roomInfo | $courseInfo",
            targetUrl = "${payload?.portalUrl ?: WidgetRepository.DEFAULT_PORTAL_URL}/jadwal"
        )
    }

    private fun sendNotification(
        context: Context,
        channelId: String,
        notificationId: Int,
        title: String,
        body: String,
        targetUrl: String
    ) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(targetUrl)).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            notificationId,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(
                if (channelId == CHANNEL_JADWAL) {
                    NotificationCompat.PRIORITY_HIGH
                } else {
                    NotificationCompat.PRIORITY_DEFAULT
                }
            )
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        try {
            NotificationManagerCompat.from(context).notify(notificationId, notification)
        } catch (_: SecurityException) {
            // Izin notifikasi dicabut oleh pengguna
        }
    }
}

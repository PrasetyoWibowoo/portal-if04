package id.web.if4.widget

import android.Manifest
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private val executor = Executors.newSingleThreadExecutor()

    private lateinit var tvPreviewSchedule: TextView
    private lateinit var tvPreviewTasks: TextView
    private lateinit var tvSyncStatus: TextView
    private lateinit var tvNotifStatus: TextView
    private lateinit var switchNotifications: Switch
    private lateinit var btnPinJadwal: Button
    private lateinit var btnPinTugas: Button
    private lateinit var btnTestNotif: Button
    private lateinit var btnRefreshNow: Button
    private lateinit var btnOpenJadwal: Button
    private lateinit var btnOpenTugas: Button
    private lateinit var btnOpenLms: Button

    private var latestPayload: WidgetPayload? = null

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) {
                WidgetNotificationHelper.setEnabled(this, true)
                updateNotificationUi()
                WidgetNotificationHelper.sendTestNotification(this, latestPayload)
            } else {
                WidgetNotificationHelper.setEnabled(this, false)
                updateNotificationUi()
                Toast.makeText(
                    this,
                    "Izin notifikasi ditolak. Aktifkan di Pengaturan Aplikasi.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        tvPreviewSchedule = findViewById(R.id.tvPreviewSchedule)
        tvPreviewTasks = findViewById(R.id.tvPreviewTasks)
        tvSyncStatus = findViewById(R.id.tvSyncStatus)
        tvNotifStatus = findViewById(R.id.tvNotifStatus)
        switchNotifications = findViewById(R.id.switchNotifications)
        btnPinJadwal = findViewById(R.id.btnPinJadwal)
        btnPinTugas = findViewById(R.id.btnPinTugas)
        btnTestNotif = findViewById(R.id.btnTestNotif)
        btnRefreshNow = findViewById(R.id.btnRefreshNow)
        btnOpenJadwal = findViewById(R.id.btnOpenJadwal)
        btnOpenTugas = findViewById(R.id.btnOpenTugas)
        btnOpenLms = findViewById(R.id.btnOpenLms)

        WidgetNotificationHelper.ensureChannels(this)
        WidgetSyncWorker.schedulePeriodicSync(this)

        latestPayload = WidgetRepository.loadCached(this)
        renderPayload(latestPayload)
        updateNotificationUi()
        syncNow()

        switchNotifications.setOnCheckedChangeListener { _, isChecked ->
            if (isChecked) {
                if (!WidgetNotificationHelper.hasNotificationPermission(this)) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                } else {
                    WidgetNotificationHelper.setEnabled(this, true)
                    updateNotificationUi()
                }
            } else {
                WidgetNotificationHelper.setEnabled(this, false)
                updateNotificationUi()
            }
        }

        btnTestNotif.setOnClickListener {
            if (!WidgetNotificationHelper.hasNotificationPermission(this)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                }
            } else {
                WidgetNotificationHelper.sendTestNotification(this, latestPayload)
                Toast.makeText(this, "Tes notifikasi dikirim.", Toast.LENGTH_SHORT).show()
            }
        }

        btnPinJadwal.setOnClickListener {
            requestPinWidget(JadwalWidgetProvider::class.java, "Jadwal IF-04")
        }

        btnPinTugas.setOnClickListener {
            requestPinWidget(TugasWidgetProvider::class.java, "Tugas IF-04")
        }

        btnRefreshNow.setOnClickListener { syncNow() }

        btnOpenJadwal.setOnClickListener {
            val base = latestPayload?.portalUrl ?: WidgetRepository.DEFAULT_PORTAL_URL
            openUrl("$base/jadwal")
        }
        btnOpenTugas.setOnClickListener {
            val base = latestPayload?.portalUrl ?: WidgetRepository.DEFAULT_PORTAL_URL
            openUrl("$base/tugas")
        }
        btnOpenLms.setOnClickListener {
            val lms = latestPayload?.lmsUrl ?: WidgetRepository.DEFAULT_LMS_URL
            openUrl(lms)
        }
    }

    override fun onResume() {
        super.onResume()
        updateNotificationUi()
    }

    private fun updateNotificationUi() {
        val permOk = WidgetNotificationHelper.hasNotificationPermission(this)
        val enabled = WidgetNotificationHelper.isEnabled(this) && permOk
        switchNotifications.setOnCheckedChangeListener(null)
        switchNotifications.isChecked = enabled
        switchNotifications.setOnCheckedChangeListener { _, isChecked ->
            if (isChecked) {
                if (!WidgetNotificationHelper.hasNotificationPermission(this)) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                } else {
                    WidgetNotificationHelper.setEnabled(this, true)
                    updateNotificationUi()
                }
            } else {
                WidgetNotificationHelper.setEnabled(this, false)
                updateNotificationUi()
            }
        }

        tvNotifStatus.text = when {
            !permOk -> "Izin notifikasi belum aktif. Nyalakan sakelar di atas untuk mengizinkan."
            enabled -> "Aktif: pengingat 30 mnt sebelum kuliah (+ ruang), tugas baru, dan deadline < 24 jam."
            else -> "Notifikasi dimatikan sementara."
        }
    }

    private fun requestPinWidget(providerClass: Class<*>, label: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = AppWidgetManager.getInstance(this)
            val provider = ComponentName(this, providerClass)
            if (manager.isRequestPinAppWidgetSupported) {
                manager.requestPinAppWidget(provider, null, null)
                return
            }
        }
        Toast.makeText(
            this,
            "Tahan layar utama HP > Widget > pilih $label.",
            Toast.LENGTH_LONG
        ).show()
    }

    private fun openUrl(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {
            Toast.makeText(this, "Tidak ada aplikasi browser untuk membuka tautan.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun syncNow() {
        btnRefreshNow.isEnabled = false
        tvSyncStatus.text = "Menyinkronkan data dari if4.web.id..."

        executor.execute {
            val fresh = WidgetRepository.fetchAndCache(applicationContext)
            if (fresh != null) {
                JadwalWidgetProvider.updateAllWidgets(applicationContext, fresh)
                TugasWidgetProvider.updateAllWidgets(applicationContext, fresh)
                WidgetNotificationHelper.processNotifications(applicationContext, fresh)
            }
            runOnUiThread {
                btnRefreshNow.isEnabled = true
                if (fresh != null) {
                    latestPayload = fresh
                    renderPayload(fresh)
                    tvSyncStatus.text = "Berhasil diperbarui (${fresh.timeLabel})"
                } else {
                    tvSyncStatus.text = "Gagal mengambil data. Periksa koneksi internet."
                }
            }
        }
    }

    private fun renderPayload(payload: WidgetPayload?) {
        if (payload == null) {
            tvPreviewSchedule.text = "Jadwal: Belum ada data tersimpan."
            tvPreviewTasks.text = "Tugas: Belum ada data tersimpan."
            return
        }

        val st = payload.scheduleStatus
        val nextDay = payload.nextDaySchedule
        tvPreviewSchedule.text = when {
            st.type == "ongoing" -> "Berlangsung: ${st.courseName} | Ruang: ${st.room} (${st.startTime} - ${st.endTime} WIB)"
            st.type == "upcoming" -> "Berikutnya: ${st.courseName} | Ruang: ${st.room} (${st.startTime} WIB)"
            nextDay != null -> "Berikutnya (${nextDay.dayLabel}): ${nextDay.courseName} | Ruang: ${nextDay.room} (${nextDay.startTime} WIB)"
            else -> "Jadwal (${payload.dayLabel}): ${st.message ?: "Tidak ada kelas aktif"}"
        }

        tvPreviewTasks.text = if (payload.activeTaskCount == 0) {
            "Tugas: Semua tugas selesai."
        } else {
            "Tugas aktif: ${payload.activeTaskCount} (${payload.urgentTaskCount} mendesak)"
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        executor.shutdownNow()
    }
}

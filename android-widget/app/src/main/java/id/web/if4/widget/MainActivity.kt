package id.web.if4.widget

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private val executor = Executors.newSingleThreadExecutor()

    private lateinit var tvPreviewSchedule: TextView
    private lateinit var tvPreviewTasks: TextView
    private lateinit var tvSyncStatus: TextView
    private lateinit var btnRefreshNow: Button
    private lateinit var btnOpenWeb: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        tvPreviewSchedule = findViewById(R.id.tvPreviewSchedule)
        tvPreviewTasks = findViewById(R.id.tvPreviewTasks)
        tvSyncStatus = findViewById(R.id.tvSyncStatus)
        btnRefreshNow = findViewById(R.id.btnRefreshNow)
        btnOpenWeb = findViewById(R.id.btnOpenWeb)

        WidgetSyncWorker.schedulePeriodicSync(this)

        renderPayload(WidgetRepository.loadCached(this))
        syncNow()

        btnRefreshNow.setOnClickListener {
            syncNow()
        }

        btnOpenWeb.setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(WidgetRepository.DEFAULT_PORTAL_URL)))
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
            }
            runOnUiThread {
                btnRefreshNow.isEnabled = true
                if (fresh != null) {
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
        tvPreviewSchedule.text = when (st.type) {
            "ongoing" -> "Berlangsung: ${st.courseName} | Ruang: ${st.room} (${st.startTime} - ${st.endTime} WIB)"
            "upcoming" -> "Berikutnya: ${st.courseName} | Ruang: ${st.room} (${st.startTime} WIB)"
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

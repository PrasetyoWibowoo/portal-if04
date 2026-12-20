package id.web.if4.widget

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

class WidgetSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val fresh = WidgetRepository.fetchAndCache(applicationContext)
        val payload = fresh ?: WidgetRepository.loadCached(applicationContext)
        JadwalWidgetProvider.updateAllWidgets(applicationContext, payload)
        TugasWidgetProvider.updateAllWidgets(applicationContext, payload)
        if (fresh != null) {
            WidgetNotificationHelper.processNotifications(applicationContext, fresh)
        }
        return if (fresh != null) Result.success() else Result.retry()
    }

    companion object {
        const val ACTION_REFRESH_WIDGETS = "id.web.if4.widget.ACTION_REFRESH_WIDGETS"
        private const val PERIODIC_WORK_NAME = "if4_widget_periodic_sync"
        private const val IMMEDIATE_WORK_NAME = "if4_widget_immediate_sync"

        fun schedulePeriodicSync(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = PeriodicWorkRequestBuilder<WidgetSyncWorker>(15, TimeUnit.MINUTES)
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                PERIODIC_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }

        fun enqueueImmediateSync(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = OneTimeWorkRequestBuilder<WidgetSyncWorker>()
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniqueWork(
                IMMEDIATE_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                request
            )
        }
    }
}

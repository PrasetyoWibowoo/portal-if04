package id.web.if4.widget

import android.content.Context
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class ScheduleStatusData(
    val type: String,
    val message: String?,
    val courseName: String?,
    val room: String?,
    val startTime: String?,
    val endTime: String?,
    val remainingMins: Int?,
    val diffMins: Int?
)

data class ScheduleItemData(
    val courseName: String,
    val startTime: String,
    val endTime: String,
    val room: String,
    val isOngoing: Boolean,
    val isPast: Boolean
)

data class TaskItemData(
    val courseName: String,
    val title: String,
    val deadlineShort: String,
    val urgencyLabel: String,
    val urgencyLevel: String,
    val isUrgent: Boolean,
    val isOverdue: Boolean
)

data class WidgetPayload(
    val timeLabel: String,
    val dayLabel: String,
    val portalUrl: String,
    val scheduleStatus: ScheduleStatusData,
    val todaySchedules: List<ScheduleItemData>,
    val tasks: List<TaskItemData>,
    val activeTaskCount: Int,
    val urgentTaskCount: Int
)

object WidgetRepository {
    const val WIDGET_API_URL = "https://if4.web.id/api/widget"
    const val DEFAULT_PORTAL_URL = "https://if4.web.id"
    private const val PREFS_NAME = "if4_widget_cache"
    private const val KEY_JSON = "last_payload_json"

    fun loadCached(context: Context): WidgetPayload? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, null) ?: return null
        return parsePayload(raw)
    }

    fun fetchAndCache(context: Context): WidgetPayload? {
        return try {
            val url = URL(WIDGET_API_URL)
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10_000
                readTimeout = 10_000
                setRequestProperty("Accept", "application/json")
            }

            try {
                if (conn.responseCode !in 200..299) {
                    return null
                }
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val parsed = parsePayload(body) ?: return null
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_JSON, body)
                    .apply()
                parsed
            } finally {
                conn.disconnect()
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun parsePayload(raw: String): WidgetPayload? {
        return try {
            val root = JSONObject(raw)
            if (!root.optBoolean("ok", false)) return null

            val stObj = root.optJSONObject("scheduleStatus") ?: JSONObject()
            val status = ScheduleStatusData(
                type = stObj.optString("type", "free"),
                message = stObj.optString("message").takeIf { it.isNotEmpty() && it != "null" },
                courseName = stObj.optString("courseName").takeIf { it.isNotEmpty() && it != "null" },
                room = stObj.optString("room").takeIf { it.isNotEmpty() && it != "null" },
                startTime = stObj.optString("startTime").takeIf { it.isNotEmpty() && it != "null" },
                endTime = stObj.optString("endTime").takeIf { it.isNotEmpty() && it != "null" },
                remainingMins = if (stObj.isNull("remainingMins")) null else stObj.optInt("remainingMins"),
                diffMins = if (stObj.isNull("diffMins")) null else stObj.optInt("diffMins")
            )

            val schedArr = root.optJSONArray("todaySchedules")
            val todaySchedules = mutableListOf<ScheduleItemData>()
            if (schedArr != null) {
                for (i in 0 until schedArr.length()) {
                    val item = schedArr.getJSONObject(i)
                    todaySchedules.add(
                        ScheduleItemData(
                            courseName = item.optString("courseName", ""),
                            startTime = item.optString("startTime", ""),
                            endTime = item.optString("endTime", ""),
                            room = item.optString("room", ""),
                            isOngoing = item.optBoolean("isOngoing", false),
                            isPast = item.optBoolean("isPast", false)
                        )
                    )
                }
            }

            val taskArr = root.optJSONArray("tasks")
            val tasks = mutableListOf<TaskItemData>()
            if (taskArr != null) {
                for (i in 0 until taskArr.length()) {
                    val item = taskArr.getJSONObject(i)
                    tasks.add(
                        TaskItemData(
                            courseName = item.optString("courseName", ""),
                            title = item.optString("title", ""),
                            deadlineShort = item.optString("deadlineShort", ""),
                            urgencyLabel = item.optString("urgencyLabel", ""),
                            urgencyLevel = item.optString("urgencyLevel", "relaxed"),
                            isUrgent = item.optBoolean("isUrgent", false),
                            isOverdue = item.optBoolean("isOverdue", false)
                        )
                    )
                }
            }

            WidgetPayload(
                timeLabel = root.optString("timeLabel", ""),
                dayLabel = root.optString("dayLabel", "Hari Ini"),
                portalUrl = root.optString("portalUrl", DEFAULT_PORTAL_URL).ifEmpty { DEFAULT_PORTAL_URL },
                scheduleStatus = status,
                todaySchedules = todaySchedules,
                tasks = tasks,
                activeTaskCount = root.optInt("activeTaskCount", tasks.size),
                urgentTaskCount = root.optInt("urgentTaskCount", 0)
            )
        } catch (_: Exception) {
            null
        }
    }
}

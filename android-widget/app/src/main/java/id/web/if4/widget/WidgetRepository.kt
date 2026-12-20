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
    val lecturerCode: String?,
    val startTime: String?,
    val endTime: String?,
    val remainingMins: Int?,
    val diffMins: Int?,
    val dayOfWeek: Int
)

data class NextDayScheduleData(
    val dayOfWeek: Int,
    val dayLabel: String,
    val daysAhead: Int,
    val courseName: String,
    val room: String,
    val startTime: String,
    val endTime: String,
    val lecturerCode: String?
)

data class ScheduleItemData(
    val id: String,
    val dayOfWeek: Int,
    val courseName: String,
    val startTime: String,
    val endTime: String,
    val room: String,
    val lecturerCode: String?,
    val isOngoing: Boolean,
    val isPast: Boolean,
    val minsUntilStart: Int?
)

data class TaskItemData(
    val id: String,
    val courseName: String,
    val title: String,
    val deadlineShort: String,
    val urgencyLabel: String,
    val urgencyLevel: String,
    val submissionUrl: String,
    val isUrgent: Boolean,
    val isOverdue: Boolean,
    val isNew: Boolean
)

data class WidgetPayload(
    val dateKey: String,
    val timeLabel: String,
    val dayOfWeek: Int,
    val dayLabel: String,
    val portalUrl: String,
    val lmsUrl: String,
    val scheduleStatus: ScheduleStatusData,
    val nextDaySchedule: NextDayScheduleData?,
    val todaySchedules: List<ScheduleItemData>,
    val tasks: List<TaskItemData>,
    val activeTaskCount: Int,
    val urgentTaskCount: Int
)

object WidgetRepository {
    const val WIDGET_API_URL = "https://if4.web.id/api/widget"
    const val DEFAULT_PORTAL_URL = "https://if4.web.id"
    const val DEFAULT_LMS_URL = "https://lms.telkomuniversity.ac.id/"
    private const val PREFS_NAME = "if4_widget_cache"
    private const val KEY_JSON = "last_payload_json"

    fun sanitizeAscii(input: String?): String {
        if (input.isNullOrBlank()) return ""
        return input
            .replace('\u2022', '|')
            .replace('\u00B7', '|')
            .replace('\u2013', '-')
            .replace('\u2014', '-')
            .replace(Regex("[^\\x20-\\x7E]"), "")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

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
                setRequestProperty("Accept-Charset", "UTF-8")
            }

            try {
                if (conn.responseCode !in 200..299) {
                    return null
                }
                val body = conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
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

    private fun JSONObject.optCleanString(key: String): String? {
        if (isNull(key)) return null
        val v = sanitizeAscii(optString(key, ""))
        return v.takeIf { it.isNotEmpty() && it != "null" }
    }

    private fun parsePayload(raw: String): WidgetPayload? {
        return try {
            val root = JSONObject(raw)
            if (!root.optBoolean("ok", false)) return null

            val dayOfWeek = root.optInt("dayOfWeek", 1)
            val stObj = root.optJSONObject("scheduleStatus") ?: JSONObject()
            val status = ScheduleStatusData(
                type = stObj.optString("type", "free"),
                message = stObj.optCleanString("message"),
                courseName = stObj.optCleanString("courseName"),
                room = stObj.optCleanString("room"),
                lecturerCode = stObj.optCleanString("lecturerCode"),
                startTime = stObj.optCleanString("startTime"),
                endTime = stObj.optCleanString("endTime"),
                remainingMins = if (stObj.isNull("remainingMins")) null else stObj.optInt("remainingMins"),
                diffMins = if (stObj.isNull("diffMins")) null else stObj.optInt("diffMins"),
                dayOfWeek = stObj.optInt("dayOfWeek", dayOfWeek)
            )

            val nextObj = root.optJSONObject("nextDaySchedule")
            val nextDaySchedule = if (nextObj != null) {
                NextDayScheduleData(
                    dayOfWeek = nextObj.optInt("dayOfWeek", 1),
                    dayLabel = sanitizeAscii(nextObj.optString("dayLabel", "Hari Berikutnya")),
                    daysAhead = nextObj.optInt("daysAhead", 1),
                    courseName = sanitizeAscii(nextObj.optString("courseName", "")),
                    room = sanitizeAscii(nextObj.optString("room", "-")),
                    startTime = sanitizeAscii(nextObj.optString("startTime", "")),
                    endTime = sanitizeAscii(nextObj.optString("endTime", "")),
                    lecturerCode = nextObj.optCleanString("lecturerCode")
                )
            } else {
                null
            }

            val schedArr = root.optJSONArray("todaySchedules")
            val todaySchedules = mutableListOf<ScheduleItemData>()
            if (schedArr != null) {
                for (i in 0 until schedArr.length()) {
                    val item = schedArr.getJSONObject(i)
                    todaySchedules.add(
                        ScheduleItemData(
                            id = item.optString("id", "$i"),
                            dayOfWeek = item.optInt("dayOfWeek", dayOfWeek),
                            courseName = sanitizeAscii(item.optString("courseName", "")),
                            startTime = sanitizeAscii(item.optString("startTime", "")),
                            endTime = sanitizeAscii(item.optString("endTime", "")),
                            room = sanitizeAscii(item.optString("room", "-")),
                            lecturerCode = item.optCleanString("lecturerCode"),
                            isOngoing = item.optBoolean("isOngoing", false),
                            isPast = item.optBoolean("isPast", false),
                            minsUntilStart = if (item.isNull("minsUntilStart")) null else item.optInt("minsUntilStart")
                        )
                    )
                }
            }

            val portalUrl = root.optCleanString("portalUrl") ?: DEFAULT_PORTAL_URL
            val lmsUrl = root.optCleanString("lmsUrl") ?: DEFAULT_LMS_URL

            val taskArr = root.optJSONArray("tasks")
            val tasks = mutableListOf<TaskItemData>()
            if (taskArr != null) {
                for (i in 0 until taskArr.length()) {
                    val item = taskArr.getJSONObject(i)
                    tasks.add(
                        TaskItemData(
                            id = item.optString("id", "task_$i"),
                            courseName = sanitizeAscii(item.optString("courseName", "")),
                            title = sanitizeAscii(item.optString("title", "")),
                            deadlineShort = sanitizeAscii(item.optString("deadlineShort", "")),
                            urgencyLabel = sanitizeAscii(item.optString("urgencyLabel", "")),
                            urgencyLevel = item.optString("urgencyLevel", "relaxed"),
                            submissionUrl = item.optCleanString("submissionUrl") ?: "$portalUrl/tugas",
                            isUrgent = item.optBoolean("isUrgent", false),
                            isOverdue = item.optBoolean("isOverdue", false),
                            isNew = item.optBoolean("isNew", false)
                        )
                    )
                }
            }

            WidgetPayload(
                dateKey = sanitizeAscii(root.optString("dateKey", "")),
                timeLabel = sanitizeAscii(root.optString("timeLabel", "")),
                dayOfWeek = dayOfWeek,
                dayLabel = sanitizeAscii(root.optString("dayLabel", "Hari Ini")),
                portalUrl = portalUrl,
                lmsUrl = lmsUrl,
                scheduleStatus = status,
                nextDaySchedule = nextDaySchedule,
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

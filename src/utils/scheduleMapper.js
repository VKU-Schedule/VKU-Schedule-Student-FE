import { getErrorMessage } from '../services/httpClient'
import { isOnGrid } from '../components/Schedule/TimetableGrid'

// Chuyển dữ liệu giữa FE và API xếp lịch v2 (Text Processing Service qua API Gateway).
// Response: schedules[].classes (snake_case), penalty (càng thấp càng tốt), unsupported, warnings, infeasible.

const EMPTY_SUBTOPICS = new Set(['', 'null', 'undefined', 'none'])

export const cleanSubtopic = (subtopic) => {
    if (typeof subtopic !== 'string') return null
    const value = subtopic.trim()
    return EMPTY_SUBTOPICS.has(value.toLowerCase()) ? null : value
}

// [{courseName, subtopic}] -> [{name, sub_topic?}] không trùng
export const toSchedulingCourses = (items) => {
    const seen = new Set()
    const courses = []
    items.forEach((item) => {
        const name = (item.courseName || '').trim()
        if (!name) return
        const subTopic = cleanSubtopic(item.subtopic)
        const key = `${name}@@${subTopic || ''}`
        if (seen.has(key)) return
        seen.add(key)
        courses.push(subTopic ? { name, sub_topic: subTopic } : { name })
    })
    return courses
}

// Lớp đã đăng ký thành công -> pinned; course = "tên @ sub_topic" khi môn có sub_topic (khớp Scheduling Service)
export const toPinned = (rows) => {
    const seen = new Set()
    const pinned = []
    rows.forEach((row) => {
        const subTopic = cleanSubtopic(row.subtopic)
        const course = subTopic ? `${row.courseName} @ ${subTopic}` : row.courseName
        if (!course || row.classNumber === undefined || row.classNumber === null || seen.has(course)) return
        seen.add(course)
        pinned.push({ course, class_index: String(row.classNumber) })
    })
    return pinned
}

const toRow = (cls, optionIndex, classIndex) => ({
    courseName: cls.course_name,
    classNumber: cls.class_index,
    language: cls.language,
    major: cls.field || '',
    classGroup: '',
    subtopic: cls.sub_topic || '',
    instructor: cls.teacher,
    dayOfWeek: cls.day,
    periods: Array.isArray(cls.periods) ? cls.periods.join(',') : (cls.periods ?? ''),
    location: cls.area,
    roomNumber: cls.room,
    weeks: '',
    capacity: cls.class_size,
    uniqueKey: `opt-${optionIndex}-${classIndex}-${cls.course_name}-${cls.class_index}-${cls.day}`
})

// Response v2 -> các phương án để hiển thị
export const mapScheduleOptions = (data) => (data?.schedules || []).map((option, index) => {
    const scheduleData = (option.classes || []).map((cls, i) => toRow(cls, index, i))
    return {
        id: `schedule-${option.rank ?? index + 1}`,
        rank: option.rank ?? index + 1,
        score: Number(option.penalty ?? 0),
        hardViolations: option.hard_violations ?? 0,
        violations: option.violations || [],
        scheduleData,
        totalClasses: scheduleData.length,
        daysPerWeek: new Set(scheduleData.filter(isOnGrid).map((s) => s.dayOfWeek)).size,
        subjects: [...new Set(scheduleData.map((s) => s.courseName))]
    }
})

// Yêu cầu đã áp dụng / chưa hỗ trợ / cảnh báo / lý do không xếp được (xem PromptAnalysis)
export const scheduleAnalysis = (data) => ({
    constraints: data?.constraints || [],
    unsupported: data?.unsupported || [],
    warnings: data?.warnings || [],
    infeasible: data?.infeasible || []
})

export const infeasibleReasons = (data) => (data?.infeasible || []).map((i) => i.reason).filter(Boolean)

// Mã lỗi của job xếp lịch có câu cố định (message của server thường là tiếng Anh / kỹ thuật)
const JOB_ERROR_MESSAGES = {
    model_busy: 'Mô hình phân tích yêu cầu đang quá tải, vui lòng thử lại sau ít phút',
    deadline_exceeded: 'Không kịp xếp lịch trong thời gian cho phép, hãy thử lại hoặc bớt số môn / yêu cầu',
    interrupted: 'Lần xếp lịch bị gián đoạn do hệ thống khởi động lại, vui lòng thử lại',
    internal_error: 'Hệ thống xếp lịch gặp lỗi, vui lòng thử lại sau'
}

// Lỗi từ API xếp lịch (hoặc job thất bại, xem jobErrorAsAxios) -> câu thông báo
export const schedulingErrorMessage = (error) => {
    const data = error?.response?.data
    if (data?.error === 'prompt_blocked') {
        const issues = (data.issues || []).map((i) => i.message).filter(Boolean)
        return [data.message, ...issues, data.suggestion && `Gợi ý: ${data.suggestion}`].filter(Boolean).join(' — ')
    }
    if (data?.error === 'parse_failed' || data?.error === 'model_not_loaded') return data.message
    const fixed = JOB_ERROR_MESSAGES[data?.error]
    if (fixed) return fixed
    if (error?.code === 'ECONNABORTED' || error?.response?.status === 504) {
        return 'Hệ thống xếp lịch phản hồi quá lâu, vui lòng thử lại'
    }
    // Lỗi của scheduler ({error, message}) hoặc body mặc định của gateway
    return getErrorMessage(error, 'Lỗi không xác định')
}

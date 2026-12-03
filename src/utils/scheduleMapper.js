import { getErrorMessage } from '../services/httpClient'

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
        daysPerWeek: new Set(scheduleData.map((s) => s.dayOfWeek)).size,
        subjects: [...new Set(scheduleData.map((s) => s.courseName))]
    }
})

// Những gì hệ thống không áp dụng được / cần báo cho sinh viên
export const scheduleNotices = (data) => ({
    unsupported: (data?.unsupported || []).map((u) => (u.reason ? `"${u.source}": ${u.reason}` : String(u.source))),
    warnings: data?.warnings || [],
    infeasible: (data?.infeasible || []).map((i) => i.reason).filter(Boolean)
})

// Lỗi từ API xếp lịch -> câu thông báo
export const schedulingErrorMessage = (error) => {
    const data = error?.response?.data
    if (data?.error === 'prompt_blocked') {
        const issues = (data.issues || []).map((i) => i.message).filter(Boolean)
        return [data.message, ...issues, data.suggestion && `Gợi ý: ${data.suggestion}`].filter(Boolean).join(' — ')
    }
    if (data?.error === 'parse_failed' || data?.error === 'model_not_loaded') return data.message
    if (error?.code === 'ECONNABORTED' || error?.response?.status === 504) {
        return 'Hệ thống xếp lịch phản hồi quá lâu, vui lòng thử lại'
    }
    // 502 của Text Processing: {error: "Lỗi khi gọi scheduler", details}; lỗi gateway: body mặc định
    return getErrorMessage(error, 'Lỗi không xác định')
}

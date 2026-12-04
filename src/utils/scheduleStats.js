import { parsePeriods } from './courseUtils'
import { DAYS } from '../components/Schedule/TimetableGrid'

export const DAY_SHORT = {
    'Thứ Hai': 'T2',
    'Thứ Ba': 'T3',
    'Thứ Tư': 'T4',
    'Thứ Năm': 'T5',
    'Thứ Sáu': 'T6',
    'Thứ Bảy': 'T7',
    'Chủ Nhật': 'CN'
}

const courseKey = (s) => `${s.courseName}|${s.subtopic ?? ''}`

// Tóm tắt một lịch: số môn, số buổi, tổng tiết/tuần, các ngày có học (theo thứ tự trong tuần)
export const summarizeSchedule = (scheduleData = []) => {
    const days = new Set(scheduleData.map((s) => s.dayOfWeek))
    return {
        courseCount: new Set(scheduleData.map(courseKey)).size,
        sessionCount: scheduleData.length,
        periodCount: scheduleData.reduce((sum, s) => sum + parsePeriods(s.periods).length, 0),
        days: DAYS.filter((d) => days.has(d))
    }
}

// Danh sách lớp sắp theo thứ trong tuần rồi theo tiết đầu
export const sortClasses = (scheduleData = []) => {
    const dayIndex = (d) => {
        const i = DAYS.indexOf(d)
        return i === -1 ? DAYS.length : i
    }
    const firstPeriod = (s) => Math.min(...parsePeriods(s.periods), 99)
    return [...scheduleData].sort((a, b) => dayIndex(a.dayOfWeek) - dayIndex(b.dayOfWeek) || firstPeriod(a) - firstPeriod(b))
}

// "1,2,3" -> "1–3"; "1,2,5" -> "1–2, 5"
export const formatPeriods = (periods) => {
    const list = [...new Set(parsePeriods(periods))].sort((a, b) => a - b)
    const parts = []
    let start = list[0]
    let prev = list[0]
    for (let i = 1; i <= list.length; i++) {
        if (list[i] === prev + 1) {
            prev = list[i]
            continue
        }
        if (start !== undefined) parts.push(start === prev ? `${start}` : `${start}–${prev}`)
        start = list[i]
        prev = list[i]
    }
    return parts.join(', ')
}

// Lịch đã lưu có prompt / parsedPrompt -> tạo bằng xếp tự động
export const isAutoSchedule = (saved) => Boolean(saved?.prompt || saved?.parsedPrompt)

// Đọc mảng lớp từ lịch đã lưu (User Service lưu dạng chuỗi JSON)
export const parseSavedClasses = (saved) => {
    if (Array.isArray(saved?.scheduleData)) return saved.scheduleData
    try {
        const data = JSON.parse(saved?.schedule || '[]')
        return Array.isArray(data) ? data : []
    } catch {
        return []
    }
}

// User Service lưu parsedPrompt dạng chuỗi JSON nhưng nhận vào là object (Map): đổi lại trước khi gửi / hiển thị
export const parsedPromptObject = (value) => {
    if (!value) return null
    if (typeof value !== 'string') return value
    try {
        return JSON.parse(value)
    } catch {
        return null
    }
}

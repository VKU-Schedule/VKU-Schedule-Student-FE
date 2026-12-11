import dayjs from 'dayjs'

// Hiển thị job xếp lịch bất đồng bộ (POST/GET /api/scheduling/jobs)

export const FINAL_STATUSES = new Set(['succeeded', 'failed'])
export const isFinalStatus = (status) => FINAL_STATUSES.has(status)

// Các bước của pipeline, theo thứ tự chạy (step của job khi đang chạy)
export const STEP_ORDER = ['guardrail', 'parse', 'sa', 'review_stats', 'scheduler']
export const STEP_LABELS = {
    guardrail: 'Kiểm tra nội dung',
    parse: 'Phân tích yêu cầu',
    sa: 'Phân tích đánh giá giảng viên',
    review_stats: 'Lấy số liệu review',
    scheduler: 'Xếp lịch'
}
const REVIEW_STEPS = new Set(['sa', 'review_stats'])

/** Các bước sẽ chạy của job: tắt lọc theo đánh giá (`use_reviews: false`) thì không có 2 bước review */
export const stepsOf = (job) => (job?.use_reviews === false
    ? STEP_ORDER.filter(step => !REVIEW_STEPS.has(step))
    : STEP_ORDER)

// Màu preset green/red: màu success của theme VKU là vàng, chữ trên tag khó đọc
export const STATUS_META = {
    queued: { label: 'Đang chờ', color: 'default' },
    running: { label: 'Đang chạy', color: 'processing' },
    succeeded: { label: 'Thành công', color: 'green' },
    failed: { label: 'Thất bại', color: 'red' }
}

export const TYPE_META = {
    schedule: { label: 'Xếp lịch', color: 'blue' },
    reschedule: { label: 'Xếp lại', color: 'geekblue' }
}

/** Câu mô tả tiến độ: "Đang chờ (còn 2 yêu cầu phía trước)" / "Đang phân tích yêu cầu..." */
export const progressText = (job) => {
    if (!job) return 'Đang gửi yêu cầu...'
    if (job.status === 'queued') {
        const ahead = Number(job.position) || 0
        return ahead > 0 ? `Đang chờ (còn ${ahead} yêu cầu phía trước)` : 'Đang chờ đến lượt...'
    }
    if (job.status === 'running') {
        const label = STEP_LABELS[job.step]
        return label ? `${label}...` : 'Đang xử lý...'
    }
    return STATUS_META[job.status]?.label || ''
}

export const formatDateTime = (value) => (value ? dayjs(value).format('HH:mm DD/MM/YYYY') : '—')

export const formatElapsed = (ms) => {
    if (ms === null || ms === undefined) return '—'
    const seconds = ms / 1000
    if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} giây`
    const minutes = Math.floor(seconds / 60)
    return `${minutes} phút ${Math.round(seconds % 60)} giây`
}

export const courseLabel = (course) => (course?.sub_topic ? `${course.name} (${course.sub_topic})` : course?.name)

/**
 * Lỗi của job đã thất bại -> dạng lỗi axios ({response: {status, data}}) để
 * schedulingErrorMessage / getErrorMessage đọc như response lỗi của API đồng bộ trước đây.
 */
export const jobErrorAsAxios = (job) => {
    const error = job?.error || {}
    const data = error.body ?? { error: error.code, message: error.message }
    return Object.assign(new Error(error.message || 'Xếp lịch thất bại'), {
        response: { status: error.status, data },
        jobId: job?.id
    })
}

// ---- Ràng buộc (JSON v2 của Scheduling Service) -> câu tiếng Việt ----
// result.constraints[] = {id, kind, level, weight, source}; source là ràng buộc gốc do model sinh,
// cùng dạng với parsed_prompt.constraints[]. Giá trị là dạng bề mặt: chuỗi, số, list (HOẶC)
// hoặc khoảng {min, max} (VKU-Schedule-SERVER-NSGA2/docs/specs/json_v2/llm-guide.md).

const METRIC_LABELS = {
    subjects_per_day: 'Số môn mỗi ngày',
    subjects_per_session: 'Số môn mỗi buổi',
    periods_per_day: 'Số tiết mỗi ngày',
    gap_periods: 'Số tiết trống giữa hai lớp',
    consecutive_periods: 'Số tiết học liên tục',
    study_days: 'Số ngày đi học trong tuần'
}

export const LEVEL_META = {
    must: { label: 'Bắt buộc', color: 'red' },
    high: { label: 'Rất quan trọng', color: 'orange' },
    normal: { label: 'Bình thường', color: 'default' }
}

const isRange = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
    && ('min' in value || 'max' in value)
const has = (value) => value !== undefined && value !== null && value !== ''

// Thêm tiền tố khi giá trị chưa có sẵn: "Sơn" -> "giảng viên Sơn", "thầy Sơn" giữ nguyên
const withPrefix = (prefix, skip = new RegExp(`^${prefix}\\b`, 'i')) => (value) => {
    const text = String(value).trim()
    return skip.test(text) ? text : `${prefix} ${text}`
}

// Khoảng {min, max} hoặc một giá trị. unit đứng trước số ("tiết "), single đứng trước giá trị đơn ("lúc ")
const rangeText = (value, { unit = '', single = '', from = 'từ', fromEnd = ' trở đi', to = 'không muộn hơn' } = {}) => {
    if (isRange(value)) {
        const { min, max } = value
        if (has(min) && has(max)) return min === max ? `${single}${unit}${min}` : `${unit}${min}–${max}`
        if (has(min)) return `${from} ${unit}${min}${fromEnd}`
        if (has(max)) return `${to} ${unit}${max}`
        return ''
    }
    if (Array.isArray(value)) return `${unit}${value.join(', ')}`
    return `${single}${unit}${value}`
}

// Thuộc tính dạng tập giá trị: list là HOẶC
const anyOf = (format) => (value) => (Array.isArray(value) ? value : [value]).map(format).join(' hoặc ')

const ATTRIBUTE_TEXT = {
    course: anyOf(withPrefix('môn')),
    class_group: anyOf((v) => `nhóm ${String(v).replace(/^\s*nhóm\s*/i, '')}`),
    teacher: anyOf(withPrefix('giảng viên', /^(giảng viên|gv|thầy|cô)\b/i)),
    language: anyOf(withPrefix('lớp')),
    day: anyOf((v) => String(v)),
    session: anyOf(withPrefix('buổi')),
    periods: (v) => rangeText(v, { unit: 'tiết ' }),
    start_period: (v) => `bắt đầu ${rangeText(v, { unit: 'tiết ' })}`,
    end_period: (v) => `kết thúc ${rangeText(v, { unit: 'tiết ' })}`,
    start_time: (v) => `bắt đầu ${rangeText(v, { single: 'lúc ' })}`,
    end_time: (v) => `kết thúc ${rangeText(v, { single: 'lúc ' })}`,
    duration: (v) => `lớp dài ${rangeText(v, { fromEnd: ' tiết trở lên', to: 'tối đa' })}${isRange(v) && !has(v.max) ? '' : ' tiết'}`,
    area: anyOf(withPrefix('khu')),
    room: anyOf(withPrefix('phòng')),
    review: (v) => `“${v?.phrase ?? ''}” (theo đánh giá)`
}

const formatFilter = (filter) => Object.entries(filter || {})
    .map(([key, value]) => (ATTRIBUTE_TEXT[key] ? ATTRIBUTE_TEXT[key](value) : `${key} ${JSON.stringify(value)}`))
    .join(', ')

const joinCourses = (courses, last = ' và ') => {
    const list = (courses || []).map(String)
    return list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')}${last}${list[list.length - 1]}`
}

const RELATION_TEXT = {
    same_day: (courses) => `${joinCourses(courses)} học chung một ngày`,
    different_day: (courses) => `${joinCourses(courses)} học ở các ngày khác nhau`,
    before: (courses) => `Trong cùng một ngày, học ${(courses || []).join(' trước ')}`
}

const limitText = ({ limit, min, max }) => {
    const label = METRIC_LABELS[limit] || limit
    if (has(min) && has(max)) return `${label}: ${min === max ? `đúng ${min}` : `từ ${min} đến ${max}`}`
    if (has(max)) return `${label}: tối đa ${max}`
    if (has(min)) return `${label}: tối thiểu ${min}`
    return label
}

/** Một ràng buộc JSON v2 gốc (hoặc chuỗi unsupported) -> câu tiếng Việt ngắn */
export const describeSource = (source) => {
    if (typeof source === 'string') return source
    if (!source || typeof source !== 'object') return ''
    let text
    if (source.prefer) text = `Ưu tiên ${formatFilter(source.prefer)}`
    else if (source.avoid) text = `Tránh ${formatFilter(source.avoid)}`
    else if (source.limit) text = limitText(source)
    else if (source.relation) text = (RELATION_TEXT[source.relation] || ((c) => `${joinCourses(c)}: ${source.relation}`))(source.courses)
    else return JSON.stringify(source)
    const scope = formatFilter(source.scope)
    return scope ? `${text} (áp dụng cho ${scope})` : text
}

/** Một phần tử result.constraints -> câu tiếng Việt ngắn */
export const describeConstraint = (constraint) => describeSource(constraint?.source ?? constraint)

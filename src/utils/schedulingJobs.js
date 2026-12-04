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

// Màu preset green/red: màu success của theme VKU là vàng, chữ trên tag khó đọc
export const STATUS_META = {
    queued: { label: 'Đang chờ', color: 'default' },
    running: { label: 'Đang chạy', color: 'processing' },
    succeeded: { label: 'Thành công', color: 'green' },
    failed: { label: 'Thất bại', color: 'red' }
}

export const TYPE_META = {
    schedule: { label: 'Xếp lịch', color: 'blue' },
    reschedule: { label: 'Xếp lại', color: 'purple' }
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

// ---- Ràng buộc đã hiểu (result.constraints của Scheduling Service) ----

const ATTRIBUTE_LABELS = {
    course: 'môn',
    class_group: 'nhóm lớp',
    teacher: 'giảng viên',
    language: 'ngôn ngữ',
    day: 'thứ',
    session: 'buổi',
    periods: 'tiết',
    start_period: 'tiết bắt đầu',
    end_period: 'tiết kết thúc',
    start_time: 'giờ bắt đầu',
    end_time: 'giờ kết thúc',
    duration: 'số tiết/buổi',
    area: 'khu',
    room: 'phòng',
    review: 'đánh giá giảng viên'
}

const METRIC_LABELS = {
    subjects_per_day: 'Số môn mỗi ngày',
    subjects_per_session: 'Số môn mỗi buổi',
    periods_per_day: 'Số tiết mỗi ngày',
    gap_periods: 'Số tiết trống giữa hai lớp',
    consecutive_periods: 'Số tiết học liên tục',
    study_days: 'Số ngày đi học trong tuần'
}

const RELATION_LABELS = {
    same_day: 'học chung một ngày',
    different_day: 'học khác ngày',
    before: 'học theo thứ tự trong ngày'
}

export const LEVEL_META = {
    must: { label: 'Bắt buộc', color: 'red' },
    high: { label: 'Rất quan trọng', color: 'orange' },
    normal: { label: 'Bình thường', color: 'default' }
}

const SENTIMENT_LABELS = { positive: 'tích cực', negative: 'tiêu cực' }

// Khoảng (thuộc tính dạng RANGE) là [[a, b], ...]; tập giá trị / tiết là list phẳng
const formatRange = ([low, high]) => {
    if (low === high) return String(low)
    if (low === null || low === undefined) return `≤ ${high}`
    if (high === null || high === undefined) return `≥ ${low}`
    return `${low}–${high}`
}

const formatValue = (value) => {
    if (Array.isArray(value)) {
        if (value.length > 0 && value.every(Array.isArray)) return value.map(formatRange).join(', ')
        return value.map(formatValue).join(', ')
    }
    if (value && typeof value === 'object') {
        if (value.phrase) {
            const sentiment = SENTIMENT_LABELS[value.sentiment]
            return `"${value.phrase}"${sentiment ? ` (${sentiment})` : ''}`
        }
        return JSON.stringify(value)
    }
    return String(value)
}

export const formatFilter = (filter) => Object.entries(filter || {})
    .map(([key, value]) => `${ATTRIBUTE_LABELS[key] || key} ${formatValue(value)}`)
    .join(', ')

/** Một ràng buộc đã chuẩn hoá -> câu tiếng Việt ngắn */
export const describeConstraint = (constraint) => {
    if (!constraint) return ''
    let text
    switch (constraint.kind) {
        case 'prefer':
            text = `Ưu tiên ${formatFilter(constraint.condition)}`
            break
        case 'avoid':
            text = `Tránh ${formatFilter(constraint.condition)}`
            break
        case 'limit': {
            const bounds = [
                constraint.min !== undefined && constraint.min !== null && `tối thiểu ${constraint.min}`,
                constraint.max !== undefined && constraint.max !== null && `tối đa ${constraint.max}`
            ].filter(Boolean).join(', ')
            text = `${METRIC_LABELS[constraint.metric] || constraint.metric}: ${bounds}`
            break
        }
        case 'relation':
            text = `${(constraint.courses || []).join(', ')}: ${RELATION_LABELS[constraint.relation] || constraint.relation}`
            break
        default:
            text = JSON.stringify(constraint.source || constraint)
    }
    const scope = formatFilter(constraint.scope)
    if (scope) text += ` (áp dụng cho ${scope})`
    const exclude = (constraint.exclude || []).map(formatFilter).filter(Boolean)
    if (exclude.length) text += ` — trừ ${exclude.join('; ')}`
    return text
}

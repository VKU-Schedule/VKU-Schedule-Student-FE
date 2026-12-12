import { describeSource } from './schedulingJobs'

/**
 * result.warnings (câu kỹ thuật của Scheduling Service: "Ràng buộc 5: 'review' …", key JSON…)
 * -> các câu ngắn cho sinh viên. Gộp các dòng cùng ý, bỏ dòng chỉ dành cho lập trình viên.
 * Mẫu câu nằm ở VKU-Schedule-SERVER-NSGA2: app/scheduling/{schema,normalize,constraints}.py,
 * app/api/v2/schedule_api.py, app/text/pipeline.py.
 */

// Chỉ có ích khi gỡ lỗi
const HIDDEN = [
    /bỏ qua key lạ/i,
    /^Bỏ tiền tố khu của 'room'/,
    /^Tài liệu đã được chuyển từ v1 sang v2/,
    /^Bỏ qua 'unsupported'/,
    /^Bỏ qua phần tử 'unsupported'/,
    /^Bỏ qua dòng \d+ của 'review_stats'/,
    /^Không kiểm tra được nội dung yêu cầu/
]

const REVIEW_DATA_DOWN = 'Lúc xếp lịch chưa lấy được dữ liệu đánh giá giảng viên, nên các yêu cầu về đánh giá giảng viên chưa được áp dụng.'

// repr() của Python: 'Trọng' hoặc "O'Neil"
const unquote = (text) => text.trim().replace(/^(['"])(.*)\1$/, '$2')
const curly = (text) => text.replace(/'([^']+)'/g, '“$1”')

const courseList = (courses) => (courses.length <= 3
    ? `môn ${courses.join(', ')}`
    : `${courses.length} môn (${courses.join(', ')})`)

export const friendlyWarnings = ({ warnings = [], constraints = [], unsupported = [] } = {}) => {
    const sourceOf = (id) => constraints.find((c) => c.id === id)?.source
        ?? unsupported.find((u) => u.index === id)?.source
    const label = (id) => {
        const text = describeSource(sourceOf(id))
        return text ? `“${text}”` : 'này'
    }
    const reviewPhrase = (id) => {
        const source = sourceOf(id) || {}
        const phrase = (source.prefer || source.avoid)?.review?.phrase
        return phrase ? `“${phrase}”` : 'về đánh giá giảng viên'
    }

    const notes = []
    const reviewGaps = new Map() // id ràng buộc review -> các môn thiếu dữ liệu
    const add = (note) => { if (!notes.includes(note)) notes.push(note) }

    warnings.forEach((raw) => {
        if (typeof raw !== 'string' || HIDDEN.some((re) => re.test(raw))) return
        let m
        if ((m = raw.match(/^Ràng buộc (\d+) và (\d+) mâu thuẫn/))) {
            add(`Hai yêu cầu ${label(+m[1])} và ${label(+m[2])} trái ngược nhau; hệ thống vẫn cố đáp ứng cả hai.`)
            return
        }
        if (/^Không (phân tích được mô tả giảng viên|lấy được số liệu review)/.test(raw)) {
            add(REVIEW_DATA_DOWN)
            return
        }
        if ((m = raw.match(/^Hệ thống chưa hiểu (\d+) ý/))) {
            add(`Hệ thống chưa hiểu ${m[1]} ý trong yêu cầu (xem mục “Chưa hỗ trợ”); lịch được xếp theo các ý còn lại.`)
            return
        }
        if ((m = raw.match(/^Không tìm thấy lớp nào của môn (.+)$/))) {
            add(`Không tìm thấy lớp nào của môn ${unquote(m[1])} trong dữ liệu học kỳ này.`)
            return
        }

        const prefixed = raw.match(/^Ràng buộc (\d+): (.*)$/)
        const id = prefixed ? +prefixed[1] : null
        const rest = prefixed ? prefixed[2] : raw

        if ((m = rest.match(/^'review': không có số liệu aspect '[^']*' cho môn (.+)$/))
            || (m = rest.match(/^'review' không quy được về giảng viên nào của môn (.+)$/))) {
            const courses = reviewGaps.get(id) || []
            m[1].split(', ').forEach((c) => { if (!courses.includes(c)) courses.push(c) })
            if (!reviewGaps.has(id)) add({ reviewId: id })
            reviewGaps.set(id, courses)
            return
        }
        if ((m = rest.match(/Có \d+ giảng viên khớp (.+?): (.+)$/))) {
            add(`“${unquote(m[1])}” khớp nhiều giảng viên (${m[2]}); lịch ưu tiên như nhau cho tất cả.`)
            return
        }
        if ((m = rest.match(/không giảng viên nào khớp (.+)$/))) {
            add(`Không có giảng viên nào tên “${unquote(m[1])}” dạy các môn đã chọn, nên bỏ qua tên này.`)
            return
        }
        if ((m = rest.match(/Có \d+ môn khớp (.+?): (.+)$/))) {
            add(`“${unquote(m[1])}” khớp nhiều môn (${m[2]}); yêu cầu được áp dụng cho tất cả các môn này.`)
            return
        }
        if ((m = rest.match(/Bỏ một giá trị của '[^']+': (.+)$/))) {
            add(`Bỏ qua một phần của yêu cầu ${id === null ? '' : `${label(id)} `}vì ${curly(m[1].charAt(0).toLowerCase() + m[1].slice(1))}.`.replace(/ {2,}/g, ' '))
            return
        }
        add(id === null ? curly(raw) : `Yêu cầu ${label(id)}: ${curly(rest)}`)
    })

    return notes.map((note) => (typeof note === 'string' ? note
        : `Chưa có đủ đánh giá về giảng viên của ${courseList(reviewGaps.get(note.reviewId))}, `
          + `nên yêu cầu ${reviewPhrase(note.reviewId)} chưa áp dụng được cho các môn này.`))
}

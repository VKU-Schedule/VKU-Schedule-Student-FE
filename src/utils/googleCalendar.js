import { formatCourseName, parsePeriods } from './courseUtils'
import { getCourseColor, toRanges } from './calendarLayout'

// Chuyển bộ lịch đã lưu (thứ + tiết) thành sự kiện lặp hàng tuần cho Google Calendar / file .ics.
// Hàm thuần, không gọi mạng (xem services/googleCalendarService.js).

export const CALENDAR_TIME_ZONE = 'Asia/Ho_Chi_Minh' // UTC+7, không có giờ mùa hè
const UTC_OFFSET_HOURS = 7
export const DEFAULT_WEEKS = 15

// Giờ bắt đầu từng tiết (phút từ 0h), khớp PERIOD_START_MINUTES ở Scheduling Service (app/scheduling/vocab.py)
const PERIOD_START_MINUTES = {
    1: 7 * 60 + 30,
    2: 8 * 60 + 30,
    3: 9 * 60 + 30,
    4: 10 * 60 + 30,
    5: 11 * 60 + 30,
    6: 13 * 60,
    7: 14 * 60,
    8: 15 * 60,
    9: 16 * 60,
    10: 17 * 60
}
const PERIOD_LENGTH_MINUTES = 50

const DAY_OFFSETS = {
    'Thứ Hai': 0,
    'Thứ Ba': 1,
    'Thứ Tư': 2,
    'Thứ Năm': 3,
    'Thứ Sáu': 4,
    'Thứ Bảy': 5,
    'Chủ Nhật': 6
}

const pad = (n) => String(n).padStart(2, '0')

// 'YYYY-MM-DD' -> Date (UTC nửa đêm), để cộng ngày không bị lệch múi giờ
const parseDate = (value) => {
    const [y, m, d] = String(value).split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d))
}
const addDays = (date, days) => new Date(date.getTime() + days * 86400000)
export const formatDate = (date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
const minutesText = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

// Thứ Hai của tuần chứa ngày đã chọn = ngày đầu tuần 1
export const weekStartMonday = (startDate) => {
    const date = parseDate(startDate)
    return addDays(date, -((date.getUTCDay() + 6) % 7))
}

// Tiết trong khung 1–10 của một lớp
const gridPeriods = (row) => parsePeriods(row?.periods).filter((p) => PERIOD_START_MINUTES[p] !== undefined)

export const isCalendarRow = (row) => DAY_OFFSETS[row?.dayOfWeek] !== undefined && gridPeriods(row).length > 0

/**
 * Cột "Tuần học" (vd. "1-8,10-15") -> danh sách tuần; rỗng / không đọc được -> tuần 1..weeks.
 */
export const parseWeeks = (value, weeks) => {
    const all = Array.from({ length: weeks }, (_, i) => i + 1)
    if (typeof value !== 'string' && typeof value !== 'number') return all
    const result = new Set()
    for (const match of String(value).matchAll(/(\d+)\s*(?:-|–|->)\s*(\d+)|(\d+)/g)) {
        const from = Number(match[1] ?? match[3])
        const to = Number(match[2] ?? match[3])
        if (from < 1 || to < from || to > 60) continue
        for (let w = from; w <= to; w++) result.add(w)
    }
    return result.size > 0 ? [...result].sort((a, b) => a - b) : all
}

// [1,2,3,6,7] -> [{start:1,count:3},{start:6,count:2}]
const weekRuns = (weekList) => toRanges(weekList).map(({ start, end }) => ({ start, count: end - start + 1 }))

const roomText = (row) => [row.location, row.roomNumber].filter((v) => v !== undefined && v !== null && String(v).trim() !== '').join('.')

const eventTitle = (row) => {
    const name = formatCourseName(row.courseName, row.subtopic)
    return row.classNumber !== undefined && row.classNumber !== null && row.classNumber !== ''
        ? `${name} (Lớp ${row.classNumber})`
        : name
}

const eventDescription = (row, start, end) => [
    row.instructor && `Giảng viên: ${row.instructor}`,
    `Tiết ${start}${end > start ? `–${end}` : ''}`,
    roomText(row) && `Phòng: ${roomText(row)}`,
    row.language && `Ngôn ngữ: ${row.language}`,
    row.classGroup && `Nhóm: ${row.classGroup}`,
    'Tạo từ VKU Smart Scheduler'
].filter(Boolean).join('\n')

/**
 * rows: các lớp của bộ lịch (courseName, classNumber, dayOfWeek, periods, location, roomNumber, instructor, weeks…)
 * startDate: 'YYYY-MM-DD' (ngày bất kỳ trong tuần 1), weeks: số tuần học
 * -> { events: [{summary, location, description, colorId, date, startTime, endTime, weekCount}], skipped: [row], firstDate, lastDate }
 */
export const buildCalendarEvents = (rows, { startDate, weeks = DEFAULT_WEEKS }) => {
    const monday = weekStartMonday(startDate)
    const events = []
    const skipped = []
    ;(rows || []).forEach((row) => {
        if (!isCalendarRow(row)) {
            skipped.push(row)
            return
        }
        const runs = weekRuns(parseWeeks(row.weeks, weeks))
        toRanges(gridPeriods(row)).forEach(({ start, end }) => {
            runs.forEach((run) => {
                const date = addDays(monday, (run.start - 1) * 7 + DAY_OFFSETS[row.dayOfWeek])
                events.push({
                    summary: eventTitle(row),
                    location: roomText(row),
                    description: eventDescription(row, start, end),
                    colorId: String((getCourseColor(row.courseName) % 11) + 1),
                    date: formatDate(date),
                    startTime: minutesText(PERIOD_START_MINUTES[start]),
                    endTime: minutesText(PERIOD_START_MINUTES[end] + PERIOD_LENGTH_MINUTES),
                    weekCount: run.count,
                    lastDate: formatDate(addDays(date, (run.count - 1) * 7))
                })
            })
        })
    })
    events.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    return {
        events,
        skipped,
        firstDate: events.length ? events[0].date : null,
        lastDate: events.reduce((max, e) => (e.lastDate > max ? e.lastDate : max), events[0]?.lastDate || null)
    }
}

const rrule = (event) => `RRULE:FREQ=WEEKLY;COUNT=${event.weekCount}`

// Sự kiện -> body của Google Calendar API (events.insert)
export const toGoogleEvent = (event) => ({
    summary: event.summary,
    location: event.location || undefined,
    description: event.description,
    colorId: event.colorId,
    start: { dateTime: `${event.date}T${event.startTime}:00`, timeZone: CALENDAR_TIME_ZONE },
    end: { dateTime: `${event.date}T${event.endTime}:00`, timeZone: CALENDAR_TIME_ZONE },
    recurrence: [rrule(event)]
})

// ---------------------------------------------------------------------------
// File .ics (RFC 5545), giờ ghi theo UTC
// ---------------------------------------------------------------------------

const icsUtc = (date, time) => {
    const [y, m, d] = date.split('-').map(Number)
    const [hh, mm] = time.split(':').map(Number)
    const utc = new Date(Date.UTC(y, m - 1, d, hh - UTC_OFFSET_HOURS, mm))
    return `${utc.getUTCFullYear()}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}00Z`
}

const icsText = (value) => String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')

// Gập dòng dài hơn 75 byte (UTF-8), dòng tiếp theo bắt đầu bằng dấu cách
const foldLine = (line) => {
    const encoder = new TextEncoder()
    if (encoder.encode(line).length <= 75) return line
    const parts = []
    let current = ''
    let size = 0
    for (const ch of line) {
        const chSize = encoder.encode(ch).length
        const limit = parts.length === 0 ? 75 : 74
        if (size + chSize > limit) {
            parts.push(current)
            current = ''
            size = 0
        }
        current += ch
        size += chSize
    }
    parts.push(current)
    return parts.join('\r\n ')
}

export const buildIcs = (events, calendarName, now = new Date()) => {
    const stamp = `${formatDate(now).replace(/-/g, '')}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//VKU Smart Scheduler//Student//VI',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        `X-WR-CALNAME:${icsText(calendarName)}`,
        `X-WR-TIMEZONE:${CALENDAR_TIME_ZONE}`
    ]
    events.forEach((event, i) => {
        lines.push(
            'BEGIN:VEVENT',
            `UID:${now.getTime()}-${i}@vku-smart-scheduler`,
            `DTSTAMP:${stamp}`,
            `DTSTART:${icsUtc(event.date, event.startTime)}`,
            `DTEND:${icsUtc(event.date, event.endTime)}`,
            rrule(event),
            `SUMMARY:${icsText(event.summary)}`,
            ...(event.location ? [`LOCATION:${icsText(event.location)}`] : []),
            `DESCRIPTION:${icsText(event.description)}`,
            'END:VEVENT'
        )
    })
    lines.push('END:VCALENDAR')
    return lines.map(foldLine).join('\r\n') + '\r\n'
}

// Tên lịch Google: "VKU · Học kỳ 1 · 2026-2027"
export const calendarNameFor = (semesterName, academicYear) =>
    ['VKU', semesterName || 'Lịch học', academicYear].filter(Boolean).join(' · ')

// Tên file an toàn từ tên lịch
export const icsFileName = (calendarName) => `${String(calendarName || 'lich-hoc')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'lich-hoc'}.ics`

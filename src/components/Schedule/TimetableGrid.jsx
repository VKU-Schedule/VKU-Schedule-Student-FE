import { CalendarOutlined, InfoCircleOutlined } from '@ant-design/icons'
import './WeeklyCalendar.css'
import { buildCalendarGrid, maxLanesForDay } from '../../utils/calendarLayout'
import { parsePeriods } from '../../utils/courseUtils'

export const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1)

// Lớp vẽ được lên lưới: có thứ trong tuần và ít nhất một tiết 1–10.
// Lớp "Thứ _", không có tiết (đồ án, lớp ESIT…) hiện ở danh sách dưới lưới.
export const isOnGrid = (schedule) => DAYS.includes(schedule?.dayOfWeek)
    && parsePeriods(schedule?.periods).some((p) => p >= PERIODS[0] && p <= PERIODS[PERIODS.length - 1])

// Thứ / tiết dạng chữ, kể cả lớp chưa có lịch ("Thứ _", tiết rỗng)
export const classTimeText = (schedule) => (isOnGrid(schedule)
    ? `${schedule.dayOfWeek}, tiết ${parsePeriods(schedule.periods).join(',')}`
    : missingTime(schedule))

function missingTime(schedule) {
    const hasDay = DAYS.includes(schedule.dayOfWeek)
    const hasPeriods = parsePeriods(schedule.periods).length > 0
    if (hasDay && !hasPeriods) return `${schedule.dayOfWeek}, chưa có tiết`
    if (!hasDay && hasPeriods) return `Tiết ${parsePeriods(schedule.periods).join(',')}, chưa có thứ`
    if (hasDay) return `${schedule.dayOfWeek}, tiết ngoài khung 1–10`
    return 'Chưa có thứ và tiết'
}

const ROW_HEIGHT = 70 // khớp với .calendar-table tbody td
const LANE_MIN_WIDTH = 120

const eventTitle = (schedule) => [
    schedule.courseName,
    schedule.classNumber && `Lớp ${schedule.classNumber}`,
    (schedule.location || schedule.roomNumber) && `Phòng ${schedule.location ?? ''}.${schedule.roomNumber ?? ''}`,
    schedule.instructor && `GV: ${schedule.instructor}`,
    schedule.periods && `Tiết ${Array.isArray(schedule.periods) ? schedule.periods.join(',') : schedule.periods}`
].filter(Boolean).join('\n')

/**
 * Lưới thời khoá biểu tuần dùng chung. Lớp trùng tiết cùng ngày hiện song song theo làn.
 * renderEvent(schedule) -> { className, onClick, badge } quyết định màu/trạng thái của từng lớp.
 */
const TimetableGrid = ({ schedules, renderEvent }) => {
    const grid = buildCalendarGrid(schedules, DAYS, PERIODS)

    const renderBlock = (item, cluster, key) => {
        const { schedule } = item
        const { className = '', onClick, badge } = renderEvent(schedule)
        const stacked = cluster.items.length > 1

        const style = { cursor: onClick ? 'pointer' : undefined }
        if (stacked) {
            const lanePct = 100 / cluster.lanes
            Object.assign(style, {
                top: `${((item.start - cluster.start) / cluster.span) * 100}%`,
                height: `${((item.end - item.start + 1) / cluster.span) * 100}%`,
                left: `${item.lane * lanePct}%`,
                width: `${lanePct}%`
            })
        } else {
            style.minHeight = cluster.span * ROW_HEIGHT - 12
        }

        return (
            <div key={key} className={`schedule-event-slot${stacked ? ' stacked' : ''}`} style={style}>
                <div
                    className={`schedule-event ${className}`}
                    title={eventTitle(schedule)}
                    onClick={onClick}
                >
                    <div className="course-name">{schedule.courseName}</div>
                    {schedule.classNumber && (
                        <div className="class-info">({schedule.classNumber})</div>
                    )}
                    <div className="room-info">
                        {schedule.location}.{schedule.roomNumber}
                    </div>
                    {schedule.instructor && (
                        <div className="instructor-info">{schedule.instructor}</div>
                    )}
                    {badge && <div className="conflict-badge">{badge}</div>}
                </div>
            </div>
        )
    }

    const unscheduled = schedules.filter((s) => !isOnGrid(s))

    const unscheduledNotice = unscheduled.length > 0 && (
        <section className="unscheduled-classes" aria-label="Lớp chưa có lịch học">
            <div className="unscheduled-head">
                <InfoCircleOutlined aria-hidden="true" />
                <span>
                    <strong>{unscheduled.length} lớp chưa có thứ hoặc tiết học</strong> nên không hiện trên lưới.
                    Lịch cụ thể của các lớp này do khoa hoặc giảng viên thông báo sau.
                </span>
            </div>
            <ul className="unscheduled-list">
                {unscheduled.map((schedule, i) => {
                    const { className = '', onClick, badge } = renderEvent(schedule)
                    const details = [
                        schedule.classNumber && `Lớp ${schedule.classNumber}`,
                        schedule.instructor,
                        missingTime(schedule)
                    ].filter(Boolean).join(' · ')
                    const content = (
                        <>
                            <span className={`course-swatch ${className.split(' ').filter((c) => c.startsWith('color-')).join(' ')}`} aria-hidden="true" />
                            <span className="unscheduled-text">
                                <span className="unscheduled-name">{schedule.courseName}</span>
                                <span className="unscheduled-details">{details}</span>
                            </span>
                            {badge && <span className="unscheduled-badge">{badge}</span>}
                        </>
                    )
                    return (
                        <li key={schedule.uniqueKey || schedule.id || i} className={`unscheduled-item ${className}`}>
                            {onClick ? (
                                <button type="button" className="unscheduled-body" onClick={onClick}>{content}</button>
                            ) : (
                                <div className="unscheduled-body">{content}</div>
                            )}
                        </li>
                    )
                })}
            </ul>
        </section>
    )

    if (schedules.length === 0) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon"><CalendarOutlined aria-hidden="true" /></div>
                <div className="empty-state-title">Chưa có lịch học nào</div>
                <div className="empty-state-description">Chọn môn học để xem lịch học</div>
            </div>
        )
    }

    return (
        <>
        <div className="weekly-calendar">
            <table className="calendar-table">
                <thead>
                    <tr>
                        <th className="period-header">TIẾT</th>
                        {DAYS.map(day => {
                            const lanes = maxLanesForDay(grid, day)
                            return (
                                <th
                                    key={day}
                                    className="day-header"
                                    style={lanes > 1 ? { minWidth: lanes * LANE_MIN_WIDTH } : undefined}
                                >
                                    <div className="day-name">{day.toUpperCase()}</div>
                                </th>
                            )
                        })}
                    </tr>
                </thead>
                <tbody>
                    {PERIODS.map(period => (
                        <tr key={period}>
                            <td className="period-cell">
                                <div className="period-number">{period}</div>
                            </td>
                            {DAYS.map(day => {
                                const cell = grid[day][period]

                                if (cell === 'occupied') return null

                                if (cell === null) {
                                    return (
                                        <td key={day} className="empty-cell">
                                            <div className="cell-content"></div>
                                        </td>
                                    )
                                }

                                const stacked = cell.items.length > 1
                                return (
                                    <td key={day} rowSpan={cell.span} className="schedule-cell">
                                        {stacked ? (
                                            <div
                                                className={`schedule-cluster lanes-${Math.min(cell.lanes, 3)}`}
                                                style={{ height: cell.span * ROW_HEIGHT - 8 }}
                                            >
                                                {cell.items.map((item, i) => renderBlock(item, cell, i))}
                                            </div>
                                        ) : (
                                            renderBlock(cell.items[0], cell, 0)
                                        )}
                                    </td>
                                )
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        {unscheduledNotice}
        </>
    )
}

export default TimetableGrid

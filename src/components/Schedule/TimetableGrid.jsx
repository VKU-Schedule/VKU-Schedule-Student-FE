import { CalendarOutlined } from '@ant-design/icons'
import './WeeklyCalendar.css'
import { buildCalendarGrid, maxLanesForDay } from '../../utils/calendarLayout'

export const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1)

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
    )
}

export default TimetableGrid

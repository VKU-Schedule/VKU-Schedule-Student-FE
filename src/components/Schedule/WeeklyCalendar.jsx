import TimetableGrid from './TimetableGrid'
import { findConflict } from '../../utils/courseUtils'
import { getCourseColor } from '../../utils/calendarLayout'

const WeeklyCalendar = ({
    schedules,
    confirmedSchedules = [],
    onSelectSchedule,
    showConflicts = false
}) => {

    // Check if schedule is confirmed
    const isConfirmed = (scheduleId) => confirmedSchedules.some(s => s.id === scheduleId)

    // Check if schedule conflicts with a confirmed class
    const hasConflict = (schedule) => {
        if (!showConflicts) return false
        if (isConfirmed(schedule.id)) return false
        return findConflict(schedule, confirmedSchedules) !== null
    }

    const renderEvent = (schedule) => {
        const confirmed = isConfirmed(schedule.id)
        const conflict = hasConflict(schedule)
        const canClick = onSelectSchedule && !conflict

        return {
            className: [
                `color-${getCourseColor(schedule.courseName)}`,
                confirmed ? 'confirmed' : 'preview',
                conflict ? 'conflict' : ''
            ].filter(Boolean).join(' '),
            onClick: canClick ? () => onSelectSchedule(schedule) : undefined,
            badge: conflict ? '⚠ Trùng lịch' : null
        }
    }

    return <TimetableGrid schedules={schedules} renderEvent={renderEvent} />
}

export default WeeklyCalendar

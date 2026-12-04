import TimetableGrid from './TimetableGrid'
import { getCourseColor } from '../../utils/calendarLayout'

const MyScheduleCalendar = ({
    schedules,
    failedClasses = []
}) => {

    // Check if schedule is marked as failed
    const isFailed = (schedule) => failedClasses.includes(schedule.uniqueKey || schedule.id)

    const renderEvent = (schedule) => {
        const failed = isFailed(schedule)
        return {
            className: `color-${getCourseColor(schedule.courseName)} ${failed ? 'failed' : 'confirmed'}`,
            badge: failed ? '⚠ Lớp lỗi' : null
        }
    }

    return <TimetableGrid schedules={schedules} renderEvent={renderEvent} />
}

export default MyScheduleCalendar

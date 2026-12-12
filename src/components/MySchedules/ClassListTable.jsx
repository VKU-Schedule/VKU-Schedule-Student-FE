import { Table, Typography } from 'antd'
import { getCourseColor } from '../../utils/calendarLayout'
import { formatPeriods, sortClasses } from '../../utils/scheduleStats'
import { DAYS } from '../Schedule/TimetableGrid'

const hasSubtopic = (v) => v && v !== 'null' && v !== 'undefined'

// Danh sách lớp của lịch, chấm màu khớp với màu ô trên thời khoá biểu
const ClassListTable = ({ classes }) => {
    const columns = [
        {
            title: 'Môn học',
            key: 'course',
            render: (_, c) => (
                <div className="ms-class-course">
                    <span className={`course-swatch color-${getCourseColor(c.courseName)}`} />
                    <div>
                        <Typography.Text strong>{c.courseName}</Typography.Text>
                        {hasSubtopic(c.subtopic) && <div className="ms-class-subtopic">{c.subtopic}</div>}
                    </div>
                </div>
            )
        },
        { title: 'Lớp', dataIndex: 'classNumber', width: 70, align: 'center' },
        { title: 'Giảng viên', dataIndex: 'instructor', render: (v) => v || '—' },
        { title: 'Thứ', dataIndex: 'dayOfWeek', width: 100, render: (v) => (DAYS.includes(v) ? v : 'Chưa có') },
        { title: 'Tiết', dataIndex: 'periods', width: 80, render: (v) => formatPeriods(v) || 'Chưa có' },
        {
            title: 'Phòng',
            key: 'room',
            width: 90,
            render: (_, c) => [c.location, c.roomNumber].filter(Boolean).join('.') || '—'
        }
    ]

    return (
        <Table
            className="ms-class-table"
            size="small"
            pagination={false}
            columns={columns}
            dataSource={sortClasses(classes).map((c, i) => ({ ...c, rowKey: c.uniqueKey || `${c.courseName}-${c.classNumber}-${c.dayOfWeek}-${i}` }))}
            rowKey="rowKey"
            scroll={{ x: 640 }}
        />
    )
}

export default ClassListTable

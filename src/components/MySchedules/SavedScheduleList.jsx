import { Card, Skeleton, Tag } from 'antd'
import { ThunderboltOutlined, EditOutlined, ClockCircleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { isAutoSchedule, parseSavedClasses, summarizeSchedule } from '../../utils/scheduleStats'

export const ScheduleKindTag = ({ saved }) => (
    isAutoSchedule(saved)
        ? <Tag color="purple" icon={<ThunderboltOutlined />}>Tự động</Tag>
        : <Tag color="gold" icon={<EditOutlined />}>Thủ công</Tag>
)

// Sidebar: các lịch đã lưu, lịch đang chọn có viền đỏ bên trái
const SavedScheduleList = ({ schedules, selectedId, loading, onSelect }) => (
    <Card className="vku-card ms-panel" title="Lịch đã lưu" extra={<span className="ms-count">{schedules.length}</span>}>
        {loading && schedules.length === 0 ? (
            <Skeleton active paragraph={{ rows: 4 }} />
        ) : (
            <div className="ms-saved-list">
                {schedules.map((saved) => {
                    const { courseCount } = summarizeSchedule(parseSavedClasses(saved))
                    const selected = saved.id === selectedId
                    return (
                        <div
                            key={saved.id}
                            role="button"
                            tabIndex={0}
                            className={`ms-saved-item${selected ? ' selected' : ''}`}
                            onClick={() => onSelect(saved)}
                            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(saved)}
                        >
                            <div className="ms-saved-title">
                                <span>{saved.semesterName || 'Lịch học'}</span>
                                {saved.academicYear && <Tag color="blue">{saved.academicYear}</Tag>}
                            </div>
                            <div className="ms-saved-meta">
                                <ScheduleKindTag saved={saved} />
                                <span>{courseCount} môn</span>
                            </div>
                            <div className="ms-saved-date">
                                <ClockCircleOutlined /> {dayjs(saved.createdAt).format('DD/MM/YYYY HH:mm')}
                            </div>
                            {saved.prompt && (
                                <div className="ms-saved-prompt" title={saved.prompt}>“{saved.prompt}”</div>
                            )}
                        </div>
                    )
                })}
            </div>
        )}
    </Card>
)

export default SavedScheduleList

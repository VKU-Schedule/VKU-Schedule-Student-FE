import { Button, Dropdown, Space } from 'antd'
import { CheckOutlined, CloseOutlined, DeleteOutlined, EyeOutlined, MoreOutlined, MessageOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { DAYS } from '../Schedule/TimetableGrid'
import { DAY_SHORT, parsedPromptObject, summarizeSchedule } from '../../utils/scheduleStats'
import { describeSource, LEVEL_META } from '../../utils/schedulingJobs'
import { ScheduleKindTag } from './SavedScheduleList'

const Stat = ({ label, value, accent, wide }) => (
    <div className={`ms-stat${wide ? ' wide' : ''}`} style={{ '--accent': accent }}>
        <div className="ms-stat-label">{label}</div>
        <div className="ms-stat-value">{value}</div>
    </div>
)

// Yêu cầu đã lưu (parsedPrompt, JSON v2) -> chip đã hiểu / chưa hỗ trợ
const ParsedPromptChips = ({ parsedPrompt }) => {
    const doc = parsedPromptObject(parsedPrompt)
    const constraints = Array.isArray(doc?.constraints) ? doc.constraints : []
    const unsupported = Array.isArray(doc?.unsupported) ? doc.unsupported : []
    if (constraints.length === 0 && unsupported.length === 0) return null
    return (
        <div className="ms-chips">
            {constraints.map((c, i) => (
                <span key={`c${i}`} className={`ms-chip ok${c.level === 'must' ? ' must' : ''}`}>
                    <CheckOutlined />
                    {c.level && c.level !== 'normal' && <b>{LEVEL_META[c.level]?.label}:</b>}
                    {describeSource(c)}
                </span>
            ))}
            {unsupported.map((u, i) => (
                <span key={`u${i}`} className="ms-chip no" title="Hệ thống chưa hỗ trợ loại yêu cầu này">
                    <CloseOutlined /> <b>Chưa hỗ trợ:</b> {describeSource(u)}
                </span>
            ))}
        </div>
    )
}

// Tiêu đề + hành động + thống kê + yêu cầu đã dùng của lịch đang chọn
const ScheduleSummary = ({ saved, onEdit, onDelete }) => {
    const { courseCount, sessionCount, periodCount, days } = summarizeSchedule(saved.scheduleData)

    return (
        <div className="ms-summary">
            <div className="ms-summary-head">
                <div>
                    <div className="ms-summary-title">
                        {saved.semesterName || 'Lịch học'}
                        {saved.academicYear && <span className="ms-summary-year"> · {saved.academicYear}</span>}
                    </div>
                    <Space size={8} className="ms-summary-sub">
                        <ScheduleKindTag saved={saved} />
                        <span>Tạo lúc {dayjs(saved.createdAt).format('HH:mm DD/MM/YYYY')}</span>
                    </Space>
                </div>
                <Space>
                    <Button type="primary" icon={<EyeOutlined />} onClick={onEdit}>
                        Sửa lỗi đăng ký
                    </Button>
                    <Dropdown
                        trigger={['click']}
                        menu={{
                            items: [{ key: 'delete', danger: true, icon: <DeleteOutlined />, label: 'Xoá lịch' }],
                            onClick: ({ key }) => key === 'delete' && onDelete()
                        }}
                    >
                        <Button icon={<MoreOutlined />} aria-label="Thêm" />
                    </Dropdown>
                </Space>
            </div>

            <div className="ms-stats">
                <Stat label="Số môn" value={courseCount} accent="var(--vku-red)" />
                <Stat label="Buổi / tuần" value={sessionCount} accent="var(--vku-navy)" />
                <Stat label="Tiết / tuần" value={periodCount} accent="#d48806" />
                <Stat
                    wide
                    label="Ngày học"
                    accent="#389e0d"
                    value={
                        <div className="ms-days">
                            {DAYS.map((d) => (
                                <span key={d} className={`ms-day${days.includes(d) ? ' on' : ''}`} title={d}>
                                    {DAY_SHORT[d]}
                                </span>
                            ))}
                        </div>
                    }
                />
            </div>

            {saved.prompt && (
                <div className="ms-prompt">
                    <div className="ms-prompt-label"><MessageOutlined /> Yêu cầu khi xếp lịch</div>
                    <div className="ms-prompt-text">{saved.prompt}</div>
                    <ParsedPromptChips parsedPrompt={saved.parsedPrompt} />
                </div>
            )}
        </div>
    )
}

export default ScheduleSummary

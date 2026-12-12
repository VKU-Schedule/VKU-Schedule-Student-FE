import { Button, Dropdown, Space } from 'antd'
import { CheckOutlined, CloseOutlined, DeleteOutlined, EyeOutlined, GoogleOutlined, MoreOutlined, MessageOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { parsedPromptObject } from '../../utils/scheduleStats'
import { describeSource, LEVEL_META } from '../../utils/schedulingJobs'
import { ScheduleKindTag } from './SavedScheduleList'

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

// Tiêu đề + hành động + yêu cầu đã dùng của lịch đang chọn
const ScheduleSummary = ({ saved, onEdit, onDelete, onAddToCalendar }) => {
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
                <Space wrap>
                    <Button icon={<GoogleOutlined />} onClick={onAddToCalendar}>
                        Thêm vào Google Calendar
                    </Button>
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

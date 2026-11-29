import { Alert } from 'antd'

// Hiện các yêu cầu hệ thống chưa áp dụng được (unsupported), cảnh báo và lý do không xếp được (infeasible)
const ScheduleNotices = ({ notices }) => {
    if (!notices) return null
    const { unsupported = [], warnings = [], infeasible = [] } = notices
    const list = (items) => (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
            {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
    )
    return (
        <div style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {infeasible.length > 0 && (
                <Alert type="error" showIcon message="Không thoả được hết ràng buộc bắt buộc" description={list(infeasible)} />
            )}
            {unsupported.length > 0 && (
                <Alert type="warning" showIcon message="Một số yêu cầu chưa được áp dụng" description={list(unsupported)} />
            )}
            {warnings.length > 0 && (
                <Alert type="info" showIcon message="Lưu ý" description={list(warnings)} />
            )}
        </div>
    )
}

export default ScheduleNotices

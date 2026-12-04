import { Tag, Tooltip } from 'antd'
import { isFinalStatus, progressText, STATUS_META, TYPE_META } from '../../utils/schedulingJobs'

// Tag trạng thái / loại của một lần xếp lịch (job)
export const JobStatusTag = ({ job }) => {
    const meta = STATUS_META[job.status] || { label: job.status, color: 'default' }
    const tag = <Tag color={meta.color}>{meta.label}</Tag>
    if (job.status === 'failed' && job.error?.message) return <Tooltip title={job.error.message}>{tag}</Tooltip>
    if (!isFinalStatus(job.status)) return <Tooltip title={progressText(job)}>{tag}</Tooltip>
    return tag
}

export const JobTypeTag = ({ type }) => {
    const meta = TYPE_META[type] || { label: type, color: 'default' }
    return <Tag color={meta.color}>{meta.label}</Tag>
}

import { Spin, Steps } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { progressText, STEP_LABELS, stepsOf } from '../../utils/schedulingJobs'

// Tiến độ của một job xếp lịch: hàng đợi, bước đang chạy và gợi ý có thể rời trang
const JobProgress = ({ job, hint = true, extra }) => {
    const running = job?.status === 'running'
    const steps = stepsOf(job)
    const current = running ? steps.indexOf(job.step) : -1

    return (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spin size="large" />
            <div style={{ marginTop: 24, fontSize: 17, fontWeight: 600, color: 'var(--text-strong)' }}>
                {progressText(job)}
            </div>
            {extra && <div style={{ marginTop: 8, color: 'var(--text-muted)' }}>{extra}</div>}

            <Steps
                size="small"
                current={current < 0 ? 0 : current}
                status={running ? 'process' : 'wait'}
                style={{ maxWidth: 760, margin: '32px auto 0', textAlign: 'left' }}
                items={steps.map((step, index) => ({
                    title: STEP_LABELS[step],
                    status: !running ? 'wait' : index < current ? 'finish' : index === current ? 'process' : 'wait'
                }))}
            />

            {hint && (
                <div style={{ marginTop: 24, color: 'var(--text-muted)', fontSize: 13 }}>
                    <InfoCircleOutlined /> Có thể rời trang, kết quả sẽ nằm trong Lịch sử xếp lịch
                </div>
            )}
        </div>
    )
}

export default JobProgress

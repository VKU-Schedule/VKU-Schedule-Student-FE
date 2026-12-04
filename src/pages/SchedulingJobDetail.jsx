import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Descriptions, Empty, List, Result, Segmented, Space, Spin, Tag, Typography } from 'antd'
import { ArrowLeftOutlined, BulbOutlined, CalendarOutlined, SaveOutlined } from '@ant-design/icons'
import { schedulingAPI } from '../services/api'
import { getErrorMessage } from '../services/httpClient'
import { useSchedulingJobs } from '../contexts/SchedulingJobsContext'
import { useSaveSchedule } from '../hooks/useSaveSchedule'
import JobProgress from '../components/Schedule/JobProgress'
import { JobStatusTag, JobTypeTag } from '../components/Schedule/JobTags'
import ScheduleNotices from '../components/Schedule/ScheduleNotices'
import MyScheduleCalendar from '../components/Schedule/MyScheduleCalendar'
import SaveScheduleModal from '../components/Schedule/SaveScheduleModal'
import { mapScheduleOptions, scheduleNotices, schedulingErrorMessage } from '../utils/scheduleMapper'
import {
    courseLabel,
    describeConstraint,
    formatDateTime,
    formatElapsed,
    isFinalStatus,
    jobErrorAsAxios,
    LEVEL_META
} from '../utils/schedulingJobs'

// Chi tiết một lần xếp lịch (GET /api/scheduling/jobs/{id}): yêu cầu, tiến độ / lỗi / kết quả
const SchedulingJobDetail = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { watchJob } = useSchedulingJobs()
    const [job, setJob] = useState(null)
    const [loadError, setLoadError] = useState(null)
    const [optionIndex, setOptionIndex] = useState(0)
    const saveSchedule = useSaveSchedule({ onSaved: () => setTimeout(() => navigate('/my-schedules'), 1000) })

    useEffect(() => {
        let cancelled = false
        setJob(null)
        setLoadError(null)
        setOptionIndex(0)
        schedulingAPI.getJob(id)
            .then((response) => { if (!cancelled) setJob(response.data) })
            .catch((error) => { if (!cancelled) setLoadError(error) })
        return () => { cancelled = true }
    }, [id])

    // Chưa xong: để SchedulingJobsContext hỏi trạng thái mỗi 2 s (và không hiện thông báo trùng)
    const final = job ? isFinalStatus(job.status) : true
    useEffect(() => {
        if (final) return undefined
        return watchJob(id, setJob, setLoadError)
    }, [id, final, watchJob])

    const result = job?.status === 'succeeded' ? job.result : null
    const options = useMemo(() => mapScheduleOptions(result), [result])
    const notices = useMemo(() => (result ? scheduleNotices(result) : null), [result])
    const selected = options[optionIndex]

    if (loadError) {
        const notFound = loadError?.response?.status === 404
        return (
            <Result
                status={notFound ? '404' : 'error'}
                title={notFound ? 'Không tìm thấy lần xếp lịch này' : 'Không thể tải lần xếp lịch'}
                subTitle={notFound ? 'Lần xếp lịch không tồn tại hoặc không thuộc tài khoản của bạn.' : getErrorMessage(loadError)}
                extra={<Button type="primary" onClick={() => navigate('/scheduling-history')}>Về Lịch sử xếp lịch</Button>}
            />
        )
    }

    if (!job) {
        return <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div>
    }

    const constraints = result?.constraints || []

    return (
        <div>
            <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/scheduling-history')} style={{ paddingLeft: 0 }}>
                Lịch sử xếp lịch
            </Button>
            <h1 style={{ color: 'var(--vku-navy)', fontWeight: 700 }}>Chi Tiết Lần Xếp Lịch</h1>

            <Card style={{ marginTop: 16 }} className="vku-card">
                <Descriptions column={{ xs: 1, md: 2, xl: 3 }} size="small">
                    <Descriptions.Item label="Loại"><JobTypeTag type={job.type} /></Descriptions.Item>
                    <Descriptions.Item label="Trạng thái"><JobStatusTag job={job} /></Descriptions.Item>
                    <Descriptions.Item label="Thời gian chạy">{formatElapsed(job.elapsed_ms)}</Descriptions.Item>
                    <Descriptions.Item label="Gửi lúc">{formatDateTime(job.created_at)}</Descriptions.Item>
                    <Descriptions.Item label="Bắt đầu">{formatDateTime(job.started_at)}</Descriptions.Item>
                    <Descriptions.Item label="Kết thúc">{formatDateTime(job.finished_at)}</Descriptions.Item>
                    <Descriptions.Item label="Yêu cầu" span={3}>
                        {job.prompt
                            ? <Typography.Text style={{ whiteSpace: 'pre-wrap' }}>{job.prompt}</Typography.Text>
                            : <Typography.Text type="secondary">(không có)</Typography.Text>}
                        {job.preferences_given && (
                            <Tag color="gold" style={{ marginLeft: 8 }}>Dùng lại yêu cầu đã phân tích</Tag>
                        )}
                    </Descriptions.Item>
                    <Descriptions.Item label="Môn học" span={3}>
                        <Space size={[4, 4]} wrap>
                            {(job.courses || []).map((course, i) => <Tag key={i} color="blue">{courseLabel(course)}</Tag>)}
                        </Space>
                    </Descriptions.Item>
                    {job.pinned?.length > 0 && (
                        <Descriptions.Item label="Lớp giữ nguyên" span={3}>
                            <Space size={[4, 4]} wrap>
                                {job.pinned.map((p, i) => <Tag key={i} color="green">{p.course} — lớp {p.class_index}</Tag>)}
                            </Space>
                        </Descriptions.Item>
                    )}
                </Descriptions>
            </Card>

            {!isFinalStatus(job.status) && (
                <Card style={{ marginTop: 24 }} className="vku-card">
                    <JobProgress job={job} />
                </Card>
            )}

            {job.status === 'failed' && (
                <Alert
                    style={{ marginTop: 24 }}
                    type="error"
                    showIcon
                    message="Xếp lịch thất bại"
                    description={schedulingErrorMessage(jobErrorAsAxios(job))}
                />
            )}

            {result && (
                <>
                    {constraints.length > 0 && (
                        <Card style={{ marginTop: 24 }} className="vku-card">
                            <div className="vku-card-header">
                                <BulbOutlined style={{ fontSize: 24, color: 'var(--vku-red)' }} />
                                <h2 className="vku-card-title">Yêu cầu hệ thống đã hiểu</h2>
                                <span className="vku-badge">{constraints.length}</span>
                            </div>
                            <List
                                size="small"
                                dataSource={constraints}
                                renderItem={(constraint) => {
                                    const level = LEVEL_META[constraint.level] || LEVEL_META.normal
                                    return (
                                        <List.Item>
                                            <Space>
                                                <Tag color={level.color}>{level.label}</Tag>
                                                <span>{describeConstraint(constraint)}</span>
                                            </Space>
                                        </List.Item>
                                    )
                                }}
                            />
                        </Card>
                    )}

                    <Card style={{ marginTop: 24 }} className="vku-card">
                        <div className="vku-card-header">
                            <CalendarOutlined style={{ fontSize: 24, color: 'var(--vku-red)' }} />
                            <h2 className="vku-card-title">Kết quả</h2>
                            <span className="vku-badge">{options.length}</span>
                            {job.type === 'schedule' && selected && (
                                <Button
                                    type="primary"
                                    icon={<SaveOutlined />}
                                    style={{ marginLeft: 'auto' }}
                                    onClick={() => saveSchedule.open({
                                        scheduleData: selected.scheduleData,
                                        prompt: result.prompt ?? job.prompt,
                                        parsedPrompt: result.parsed_prompt || null
                                    })}
                                >
                                    Lưu lịch này
                                </Button>
                            )}
                        </div>

                        <ScheduleNotices notices={notices} />

                        {options.length === 0 ? (
                            <Empty description="Không tìm thấy phương án nào" />
                        ) : (
                            <>
                                <Segmented
                                    block
                                    value={optionIndex}
                                    onChange={setOptionIndex}
                                    style={{ marginBottom: 12 }}
                                    options={options.map((option, index) => ({
                                        value: index,
                                        label: `Phương án ${index + 1} · điểm phạt ${option.score}`
                                    }))}
                                />
                                <div style={{ marginBottom: 12, color: '#666' }}>
                                    <Space split="|">
                                        <span>{selected.totalClasses} lớp học</span>
                                        <span>{selected.daysPerWeek} ngày/tuần</span>
                                        <span>{selected.subjects.length} môn</span>
                                        {selected.hardViolations > 0 && (
                                            <Tag color="red">Vi phạm {selected.hardViolations} ràng buộc bắt buộc</Tag>
                                        )}
                                    </Space>
                                    <div style={{ fontSize: 12, color: '#888' }}>Điểm phạt càng thấp thì lịch càng khớp yêu cầu</div>
                                </div>
                                <MyScheduleCalendar schedules={selected.scheduleData} failedClasses={[]} />
                            </>
                        )}
                    </Card>
                </>
            )}

            <SaveScheduleModal {...saveSchedule.modalProps} />
        </div>
    )
}

export default SchedulingJobDetail

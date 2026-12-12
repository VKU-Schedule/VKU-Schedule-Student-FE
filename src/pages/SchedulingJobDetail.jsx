import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Descriptions, Empty, Result, Segmented, Space, Spin, Tag, Tooltip, Typography } from 'antd'
import { ArrowLeftOutlined, FileSearchOutlined, CalendarOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons'
import { schedulingAPI } from '../services/api'
import { getErrorMessage } from '../services/httpClient'
import { useSchedulingJobs } from '../contexts/SchedulingJobsContext'
import { useSaveSchedule } from '../hooks/useSaveSchedule'
import JobProgress from '../components/Schedule/JobProgress'
import { JobStatusTag, JobTypeTag } from '../components/Schedule/JobTags'
import PromptAnalysis from '../components/Schedule/PromptAnalysis'
import MyScheduleCalendar from '../components/Schedule/MyScheduleCalendar'
import SaveScheduleModal from '../components/Schedule/SaveScheduleModal'
import EditJobModal from '../components/Schedule/EditJobModal'
import { mapScheduleOptions, scheduleAnalysis, schedulingErrorMessage } from '../utils/scheduleMapper'
import {
    courseLabel,
    formatDateTime,
    formatElapsed,
    isFinalStatus,
    jobErrorAsAxios
} from '../utils/schedulingJobs'
import { describeWeightOverrides } from '../constants/cpsatWeights'

// Chi tiết một lần xếp lịch (GET /api/scheduling/jobs/{id}): yêu cầu, tiến độ / lỗi / kết quả
const SchedulingJobDetail = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { watchJob } = useSchedulingJobs()
    const [job, setJob] = useState(null)
    const [loadError, setLoadError] = useState(null)
    const [optionIndex, setOptionIndex] = useState(0)
    const [editOpen, setEditOpen] = useState(false)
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
    const analysis = useMemo(() => (result ? scheduleAnalysis(result) : null), [result])
    const selected = options[optionIndex]
    const weightOverrides = useMemo(() => describeWeightOverrides(job?.weights), [job?.weights])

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

    return (
        <div>
            <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/scheduling-history')} style={{ paddingLeft: 0 }}>
                Lịch sử xếp lịch
            </Button>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <h1 style={{ color: 'var(--vku-navy)', fontWeight: 700, margin: 0 }}>Chi Tiết Lần Xếp Lịch</h1>
                <Tooltip title={isFinalStatus(job.status) ? '' : 'Đợi lần xếp lịch này chạy xong'}>
                    <Button
                        icon={<EditOutlined />}
                        onClick={() => setEditOpen(true)}
                        disabled={!isFinalStatus(job.status)}
                    >
                        Chỉnh sửa và xếp lại
                    </Button>
                </Tooltip>
            </div>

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
                    <Descriptions.Item label="Tuỳ chọn" span={3}>
                        <Space size={[4, 4]} wrap>
                            {job.use_reviews === false
                                ? <Tag>Không lọc theo đánh giá</Tag>
                                : <Tag color="cyan">Lọc theo đánh giá</Tag>}
                            {weightOverrides.length > 0
                                ? weightOverrides.map(w => (
                                    <Tag key={w.label} color="orange">{w.label}: {w.value} (mặc định {w.default})</Tag>
                                ))
                                : <Tag>Trọng số mặc định</Tag>}
                        </Space>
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
                    <Card style={{ marginTop: 24 }} className="vku-card">
                        <div className="vku-card-header">
                            <FileSearchOutlined aria-hidden="true" style={{ fontSize: 24, color: 'var(--vku-red)' }} />
                            <h2 className="vku-card-title">Phân tích yêu cầu</h2>
                            {selected && (
                                <span style={{ marginLeft: 'auto', color: '#888', fontSize: 12 }}>
                                    Đạt / chưa đạt tính theo phương án {optionIndex + 1}
                                </span>
                            )}
                        </div>
                        <PromptAnalysis analysis={analysis} violations={selected?.violations} />
                    </Card>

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
            <EditJobModal job={job} open={editOpen} onClose={() => setEditOpen(false)} />
        </div>
    )
}

export default SchedulingJobDetail

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Modal, Space, Steps, Tag, message } from 'antd'
import { ArrowLeftOutlined, ArrowRightOutlined, EditOutlined, ScheduleOutlined } from '@ant-design/icons'
import PreferencesStep from './PreferencesStep'
import WeightsStep from './WeightsStep'
import CourseSearch from '../Course/CourseSearch'
import { isDetachedError, useSchedulingJobs } from '../../contexts/SchedulingJobsContext'
import { appendTemplate } from '../../constants/promptTemplates'
import { DEFAULT_GROUP_WEIGHTS, fromWeightOverrides, toWeightOverrides } from '../../constants/cpsatWeights'
import { cleanSubtopic, scheduleAnalysis, schedulingErrorMessage, toSchedulingCourses } from '../../utils/scheduleMapper'
import { jobErrorAsAxios } from '../../utils/schedulingJobs'
import { formatCourseName } from '../../utils/courseUtils'

// Khoá so trùng môn: tên + sub_topic (id của môn từ job và từ ô tìm có thể khác dạng)
const courseIdentity = (course) => `${(course.courseName || '').trim()}|${cleanSubtopic(course.subtopic) || ''}`

// {name, sub_topic?} của job -> dạng môn dùng ở trang Chọn môn
const fromJobCourses = (courses) => (courses || [])
    .filter((c) => c?.name)
    .map((c) => ({ id: `${c.name}|${c.sub_topic ?? ''}`, courseName: c.name, subtopic: c.sub_topic ?? null }))

/**
 * Sửa một lần xếp lịch đã xong (môn, câu yêu cầu, lọc theo đánh giá, trọng số) rồi gửi thành lần xếp mới.
 * Gửi xong chuyển sang trang chi tiết của lần mới (tiến độ + kết quả hiện ở đó).
 */
const EditJobModal = ({ job, open, onClose }) => {
    const navigate = useNavigate()
    const { runJob } = useSchedulingJobs()
    const [step, setStep] = useState(0)
    const [courses, setCourses] = useState([])
    const [prompt, setPrompt] = useState('')
    const [useReviews, setUseReviews] = useState(true)
    const [weights, setWeights] = useState(DEFAULT_GROUP_WEIGHTS)
    const [submitting, setSubmitting] = useState(false)
    const abortRef = useRef(null)

    // Mỗi lần mở: điền lại từ job
    useEffect(() => {
        if (!open || !job) return
        setStep(0)
        setCourses(fromJobCourses(job.courses))
        setPrompt(job.prompt || '')
        setUseReviews(job.use_reviews !== false)
        setWeights(fromWeightOverrides(job.weights))
        setSubmitting(false)
    }, [open, job])

    useEffect(() => () => abortRef.current?.abort(), [])

    const previousIssue = useMemo(() => {
        if (!job) return null
        if (job.status === 'failed') {
            return { type: 'warning', text: `Lần trước lỗi: ${schedulingErrorMessage(jobErrorAsAxios(job))}` }
        }
        const unsupported = job.result ? scheduleAnalysis(job.result).unsupported : []
        if (unsupported.length > 0) {
            return {
                type: 'info',
                text: `Lần trước hệ thống chưa hiểu ${unsupported.length} ý trong yêu cầu (xem mục "Phân tích yêu cầu" ở trang này). Bạn có thể diễn đạt lại.`
            }
        }
        return null
    }, [job])

    const addCourse = (course) => {
        if (courses.some((c) => courseIdentity(c) === courseIdentity(course))) {
            message.warning('Môn học đã có trong danh sách')
            return
        }
        setCourses([...courses, course])
    }

    const removeCourse = (course) => {
        setCourses(courses.filter((c) => courseIdentity(c) !== courseIdentity(course)))
    }

    const validate = () => {
        if (courses.length === 0) {
            message.warning('Vui lòng giữ lại ít nhất một môn học')
            return false
        }
        if (!prompt.trim()) {
            message.warning('Vui lòng nhập yêu cầu xếp lịch')
            return false
        }
        return true
    }

    const handleSubmit = async () => {
        if (!validate()) return
        setSubmitting(true)
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        const overrides = toWeightOverrides(weights)
        const body = {
            type: 'schedule',
            courses: toSchedulingCourses(courses),
            prompt,
            use_reviews: useReviews,
            ...(overrides && { weights: overrides })
        }
        try {
            // Chỉ chờ tới khi job mới được tạo: lần onProgress đầu tiên đã có id; sau đó ngừng chờ ở đây
            // (job vẫn chạy, SchedulingJobsContext báo khi xong) và chuyển sang trang của job mới.
            await runJob(body, {
                signal: controller.signal,
                onProgress: (created) => {
                    if (controller.signal.aborted || !created?.id) return
                    controller.abort()
                    message.success('Đã gửi lần xếp lịch mới')
                    onClose()
                    navigate(`/scheduling-history/${created.id}`)
                }
            })
        } catch (error) {
            if (isDetachedError(error)) return
            message.error({ content: 'Không thể gửi yêu cầu xếp lịch: ' + schedulingErrorMessage(error), duration: 8 })
        } finally {
            if (abortRef.current === controller) abortRef.current = null
            setSubmitting(false)
        }
    }

    const courseEditor = (
        <div style={{ marginBottom: 16 }}>
            <strong>Môn học ({courses.length}):</strong>
            <div style={{ marginTop: 8, marginBottom: 8 }}>
                <Space wrap>
                    {courses.map((course) => {
                        const label = formatCourseName(course.courseName, course.subtopic)
                        return (
                            <Tag
                                key={courseIdentity(course)}
                                color="blue"
                                closable
                                onClose={(e) => {
                                    e.preventDefault()
                                    removeCourse(course)
                                }}
                                closeIcon={<span aria-label={`Bỏ môn ${label}`}>×</span>}
                            >
                                {label}
                            </Tag>
                        )
                    })}
                    {courses.length === 0 && <span style={{ color: '#888' }}>Chưa có môn nào</span>}
                </Space>
            </div>
            <CourseSearch onCourseSelect={addCourse} />
        </div>
    )

    return (
        <Modal
            title={
                <Space>
                    <EditOutlined style={{ color: '#ff4d4f' }} />
                    <span>Chỉnh sửa và xếp lại</span>
                </Space>
            }
            open={open}
            onCancel={onClose}
            width={1000}
            destroyOnHidden
            footer={
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => setStep(0)} disabled={step === 0 || submitting}>
                        Quay lại
                    </Button>
                    {step === 0 ? (
                        <Button type="primary" icon={<ArrowRightOutlined />} onClick={() => validate() && setStep(1)}>
                            Tiếp theo
                        </Button>
                    ) : (
                        <Button type="primary" danger icon={<ScheduleOutlined />} onClick={handleSubmit} loading={submitting}>
                            Bắt đầu xếp lịch
                        </Button>
                    )}
                </Space>
            }
        >
            <Steps
                current={step}
                style={{ marginBottom: 24 }}
                items={[{ title: 'Môn học và yêu cầu' }, { title: 'Cấu hình trọng số' }]}
            />

            {step === 0 && (
                <>
                    {previousIssue && (
                        <Alert type={previousIssue.type} showIcon style={{ marginBottom: 16 }} message={previousIssue.text} />
                    )}
                    {job?.pinned?.length > 0 && (
                        <Alert
                            type="info"
                            showIcon
                            style={{ marginBottom: 16 }}
                            message="Lần xếp mới không giữ các lớp đã đăng ký của lần này"
                        />
                    )}
                    <PreferencesStep
                        courseEditor={courseEditor}
                        prompt={prompt}
                        onPromptChange={setPrompt}
                        onInsertTemplate={(text) => setPrompt(appendTemplate(prompt, text))}
                        useReviews={useReviews}
                        onUseReviewsChange={setUseReviews}
                    />
                </>
            )}

            {step === 1 && (
                <WeightsStep
                    weights={weights}
                    onWeightChange={(key, value) => setWeights({ ...weights, [key]: value })}
                    onResetWeights={() => setWeights(DEFAULT_GROUP_WEIGHTS)}
                />
            )}
        </Modal>
    )
}

export default EditJobModal

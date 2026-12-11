import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Row, Col, Tabs, Button, message } from 'antd'
import { DeleteOutlined, ScheduleOutlined, EditOutlined, BookOutlined } from '@ant-design/icons'
import Panel from '../components/ui/Panel'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import './SelectCourses.css'
import CourseSelector from '../components/Course/CourseSelector'
import CourseSearch from '../components/Course/CourseSearch'
import AutoScheduleModal from '../components/Schedule/AutoScheduleModal'
import SaveScheduleModal from '../components/Schedule/SaveScheduleModal'
import { formatCourseName } from '../utils/courseUtils'
import { infeasibleReasons, mapScheduleOptions, scheduleAnalysis, schedulingErrorMessage, toSchedulingCourses } from '../utils/scheduleMapper'
import { isDetachedError, useSchedulingJobs } from '../contexts/SchedulingJobsContext'
import { useSaveSchedule } from '../hooks/useSaveSchedule'
import { DEFAULT_GROUP_WEIGHTS, toWeightOverrides } from '../constants/cpsatWeights'

const SelectCourses = () => {
    const navigate = useNavigate()
    const { runJob } = useSchedulingJobs()
    const [selectedCourses, setSelectedCourses] = useState([])

    // Auto schedule modal states
    const [autoScheduleModalVisible, setAutoScheduleModalVisible] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)

    // Step 1: Preferences/Prompt
    const [prompt, setPrompt] = useState('Tôi muốn đi học ít ngày nhất')

    // Lọc giảng viên theo đánh giá (gọi Review Service khi prompt có yêu cầu về đánh giá)
    const [useReviews, setUseReviews] = useState(true)

    // Step 2: Trọng số theo nhóm khoá của CP-SAT (mặc định = trọng số trong vocab.py)
    const [weights, setWeights] = useState(DEFAULT_GROUP_WEIGHTS)

    // Step 3: Optimization
    const [optimizing, setOptimizing] = useState(false)
    const [optimizedSchedules, setOptimizedSchedules] = useState([])
    const [selectedScheduleIndex, setSelectedScheduleIndex] = useState(null)
    const [parsedPrompt, setParsedPrompt] = useState(null) // Store parsed_prompt from API
    const [analysis, setAnalysis] = useState(null) // constraints / unsupported / warnings / infeasible từ API

    const [jobProgress, setJobProgress] = useState(null) // trạng thái job xếp lịch đang chờ
    // Huỷ việc chờ job khi đóng modal / rời trang (job vẫn chạy, xong sẽ có thông báo)
    const jobAbortRef = useRef(null)
    const detachJob = () => {
        jobAbortRef.current?.abort()
        jobAbortRef.current = null
    }
    useEffect(() => detachJob, [])

    // Step 4: Save
    const saveSchedule = useSaveSchedule({
        onSaved: () => {
            setAutoScheduleModalVisible(false)
            // Navigate to my schedules page after 1 second
            setTimeout(() => navigate('/my-schedules'), 1000)
        }
    })

    const handleCourseSelect = (course) => {
        // Check if course already selected
        const exists = selectedCourses.find(c => c.id === course.id)
        if (exists) {
            message.warning('Môn học đã được chọn')
            return
        }

        setSelectedCourses([...selectedCourses, course])
        message.success(`Đã thêm môn: ${course.courseName}`)
    }

    const handleRemoveCourse = (courseId) => {
        setSelectedCourses(selectedCourses.filter(c => c.id !== courseId))
        message.info('Đã xóa môn học')
    }

    const handleClearAll = () => {
        setSelectedCourses([])
        message.info('Đã xóa tất cả môn học')
    }

    const handleAutoSchedule = () => {
        if (selectedCourses.length === 0) {
            message.warning('Vui lòng chọn ít nhất một môn học')
            return
        }

        // Reset states and open modal
        setCurrentStep(0)
        setPrompt('Tôi muốn đi học ít ngày nhất')
        setUseReviews(true)
        setWeights(DEFAULT_GROUP_WEIGHTS)
        setOptimizedSchedules([])
        setAnalysis(null)
        setSelectedScheduleIndex(null)
        setAutoScheduleModalVisible(true)
    }

    // Quick templates for prompt
    const promptTemplates = [
        { label: 'Học buổi sáng', text: 'tôi thích học buổi sáng' },
        { label: 'Học buổi chiều', text: 'tôi thích học buổi chiều' },
        { label: 'Không học cuối tuần', text: 'không học thứ bảy và chủ nhật' },
        { label: 'Tập trung trong tuần', text: 'tôi muốn học tập trung từ thứ hai đến thứ sáu' },
        { label: 'Không khoảng trống', text: 'tránh khoảng trống giữa các tiết học' }
    ]

    const insertTemplate = (template) => {
        const newPrompt = prompt ? `${prompt}, ${template}` : template
        setPrompt(newPrompt)
    }

    const handleWeightChange = (key, value) => {
        setWeights({ ...weights, [key]: value })
    }

    // Run optimization
    const handleOptimize = async () => {
        if (!prompt.trim()) {
            message.warning('Vui lòng nhập yêu cầu tối ưu hóa')
            return
        }

        setOptimizing(true)
        setJobProgress(null)
        setCurrentStep(2)
        detachJob()
        const controller = new AbortController()
        jobAbortRef.current = controller

        try {
            const courses = toSchedulingCourses(selectedCourses)
            const overrides = toWeightOverrides(weights)
            const body = { type: 'schedule', courses, prompt, use_reviews: useReviews, ...(overrides && { weights: overrides }) }
            console.log('Scheduling request:', body)

            // Job bất đồng bộ: Guardrail -> model -> (SA -> review stats nếu bật lọc theo đánh giá) -> scheduler (CP-SAT)
            const result = await runJob(
                body,
                { onProgress: setJobProgress, signal: controller.signal }
            )
            console.log('Scheduling result:', result)

            const convertedSchedules = mapScheduleOptions(result)
            setAnalysis(scheduleAnalysis(result))
            // parsed_prompt (JSON v2, đã điền review) được lưu kèm lịch để xếp lại sau này
            setParsedPrompt(result.parsed_prompt || null)

            if (convertedSchedules.length > 0) {
                setOptimizedSchedules(convertedSchedules)
                message.success(`Đã tìm thấy ${convertedSchedules.length} phương án tối ưu`)
                setCurrentStep(3)
            } else {
                const reasons = infeasibleReasons(result)
                message.warning(reasons.length ? `Không tìm thấy phương án: ${reasons.join('; ')}` : 'Không tìm thấy phương án tối ưu nào')
                setCurrentStep(1)
            }
        } catch (error) {
            if (isDetachedError(error)) return // đã đóng modal / rời trang
            console.error('Optimization error:', error)
            message.error({ content: 'Không thể xếp lịch tự động: ' + schedulingErrorMessage(error), duration: 8 })
            setCurrentStep(error?.response?.status === 422 ? 0 : 1)
        } finally {
            if (jobAbortRef.current === controller) jobAbortRef.current = null
            if (!controller.signal.aborted) setOptimizing(false)
        }
    }

    const handleOpenSaveModal = () => {
        if (selectedScheduleIndex === null) {
            message.warning('Vui lòng chọn một phương án')
            return
        }
        saveSchedule.open({
            scheduleData: optimizedSchedules[selectedScheduleIndex].scheduleData,
            prompt,
            parsedPrompt
        })
    }

    // Step navigation
    const handleNext = () => {
        if (currentStep === 0 && !prompt.trim()) {
            message.warning('Vui lòng nhập yêu cầu tối ưu hóa')
            return
        }
        if (currentStep === 1) {
            handleOptimize()
            return
        }
        setCurrentStep(currentStep + 1)
    }

    const handlePrev = () => {
        // Từ kết quả quay về bước cấu hình (bước "Tối ưu hóa" chỉ là màn hình chờ)
        setCurrentStep(currentStep === 3 ? 1 : currentStep - 1)
    }

    const handleManualSchedule = () => {
        // Pass selected courses to manual schedule page
        navigate('/manual-schedule', { state: { selectedCourses } })
    }

    const tabItems = [
        {
            key: 'dropdown',
            label: 'Chọn theo lớp sinh hoạt',
            children: <CourseSelector onCourseSelect={handleCourseSelect} />
        },
        {
            key: 'search',
            label: 'Tìm theo tên môn',
            children: <CourseSearch onCourseSelect={handleCourseSelect} />
        }
    ]

    const totalCredits = selectedCourses.reduce((sum, c) => sum + (Number(c.totalCredits) || 0), 0)

    return (
        <div>
            <PageHeader
                title="Chọn môn học"
                description="Thêm các môn muốn đăng ký, sau đó xếp lịch tự động theo mong muốn hoặc tự chọn từng lớp."
            />

            <Row gutter={[16, 16]}>
                <Col xs={24} xl={13}>
                    <Panel title="Tìm môn học">
                        <Tabs items={tabItems} />
                    </Panel>
                </Col>

                <Col xs={24} xl={11}>
                    <Panel
                        title={<>Môn học đã chọn <span className="vku-badge">{selectedCourses.length}</span></>}
                        extra={selectedCourses.length > 0 && (
                            <Button size="small" onClick={handleClearAll}>Xoá tất cả</Button>
                        )}
                    >
                        {selectedCourses.length === 0 ? (
                            <EmptyState
                                icon={<BookOutlined />}
                                title="Chưa chọn môn học nào"
                                description="Chọn môn ở khung “Tìm môn học”."
                            />
                        ) : (
                            <>
                                <ol className="sc-list">
                                    {selectedCourses.map((course) => (
                                        <li key={course.id} className="sc-item">
                                            <div className="sc-item__main">
                                                <div className="sc-item__name">{formatCourseName(course.courseName, course.subtopic)}</div>
                                                <div className="sc-item__meta">
                                                    LT {course.theoryCredits || 0} · TH {course.practicalCredits || 0} · <strong>{course.totalCredits} TC</strong>
                                                </div>
                                            </div>
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DeleteOutlined />}
                                                aria-label={`Bỏ môn ${course.courseName}`}
                                                onClick={() => handleRemoveCourse(course.id)}
                                            />
                                        </li>
                                    ))}
                                </ol>
                                <div className="sc-total">
                                    Tổng: <strong>{selectedCourses.length} môn · {totalCredits} tín chỉ</strong>
                                </div>

                                <div className="action-buttons">
                                    <Button size="large" icon={<EditOutlined />} onClick={handleManualSchedule}>
                                        Xếp lịch thủ công
                                    </Button>
                                    <Button type="primary" size="large" icon={<ScheduleOutlined />} onClick={handleAutoSchedule}>
                                        Xếp lịch tự động
                                    </Button>
                                </div>
                            </>
                        )}
                    </Panel>
                </Col>
            </Row>

            {/* Auto Schedule Modal */}
            <AutoScheduleModal
                visible={autoScheduleModalVisible}
                onCancel={() => {
                    if (optimizing) message.info('Xếp lịch vẫn chạy nền, kết quả sẽ nằm trong Lịch sử xếp lịch')
                    detachJob()
                    setOptimizing(false)
                    setAutoScheduleModalVisible(false)
                    setCurrentStep(0)
                    setOptimizedSchedules([])
                    setSelectedScheduleIndex(null)
                }}
                currentStep={currentStep}
                onPrev={handlePrev}
                onNext={handleNext}
                selectedCourses={selectedCourses}
                prompt={prompt}
                onPromptChange={setPrompt}
                promptTemplates={promptTemplates}
                onInsertTemplate={insertTemplate}
                useReviews={useReviews}
                onUseReviewsChange={setUseReviews}
                weights={weights}
                onWeightChange={handleWeightChange}
                onResetWeights={() => setWeights(DEFAULT_GROUP_WEIGHTS)}
                optimizing={optimizing}
                jobProgress={jobProgress}
                onOptimize={handleOptimize}
                optimizedSchedules={optimizedSchedules}
                analysis={analysis}
                selectedScheduleIndex={selectedScheduleIndex}
                onSelectSchedule={setSelectedScheduleIndex}
                onSave={handleOpenSaveModal}
            />

            {/* Save Schedule Modal */}
            <SaveScheduleModal {...saveSchedule.modalProps} />
        </div>
    )
}

export default SelectCourses

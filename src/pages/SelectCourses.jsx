import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Tabs, List, Button, Tag, Space, message } from 'antd'
import { DeleteOutlined, ThunderboltOutlined, EditOutlined, CheckCircleOutlined } from '@ant-design/icons'
import CourseSelector from '../components/Course/CourseSelector'
import CourseSearch from '../components/Course/CourseSearch'
import AutoScheduleModal from '../components/Schedule/AutoScheduleModal'
import SaveScheduleModal from '../components/Schedule/SaveScheduleModal'
import { formatCourseName } from '../utils/courseUtils'
import { mapScheduleOptions, scheduleNotices, schedulingErrorMessage, toSchedulingCourses } from '../utils/scheduleMapper'
import { isDetachedError, useSchedulingJobs } from '../contexts/SchedulingJobsContext'
import { useSaveSchedule } from '../hooks/useSaveSchedule'

const SelectCourses = () => {
    const navigate = useNavigate()
    const { runJob } = useSchedulingJobs()
    const [selectedCourses, setSelectedCourses] = useState([])

    // Auto schedule modal states
    const [autoScheduleModalVisible, setAutoScheduleModalVisible] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)

    // Step 1: Preferences/Prompt
    const [prompt, setPrompt] = useState('Tối ưu hóa lịch học với ít ngày học nhất, tránh trùng lịch')

    // Step 2: Weights
    const [weights, setWeights] = useState({
        teacher: 3,
        classGroup: 3,
        day: 3,
        consecutive: 3,
        rest: 3,
        room: 3
    })

    // Step 3: Optimization
    const [optimizing, setOptimizing] = useState(false)
    const [optimizedSchedules, setOptimizedSchedules] = useState([])
    const [selectedScheduleIndex, setSelectedScheduleIndex] = useState(null)
    const [parsedPrompt, setParsedPrompt] = useState(null) // Store parsed_prompt from API
    const [notices, setNotices] = useState(null) // unsupported / warnings / infeasible từ API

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
        setPrompt('Tối ưu hóa lịch học với ít ngày học nhất, tránh trùng lịch')
        setWeights({
            teacher: 3,
            classGroup: 3,
            day: 3,
            consecutive: 3,
            rest: 3,
            room: 3
        })
        setOptimizedSchedules([])
        setNotices(null)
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

    // Weight configuration
    const weightConfigs = [
        { key: 'teacher', label: 'Giảng viên', description: 'Ưu tiên giảng viên phù hợp', icon: '👨‍🏫' },
        { key: 'classGroup', label: 'Nhóm lớp', description: 'Học cùng nhóm bạn', icon: '👥' },
        { key: 'day', label: 'Ngày học', description: 'Phân bổ ngày học hợp lý', icon: '📅' },
        { key: 'consecutive', label: 'Tiết liên tiếp', description: 'Học các tiết liên tiếp nhau', icon: '⏱️' },
        { key: 'rest', label: 'Khoảng nghỉ', description: 'Có thời gian nghỉ giữa các tiết', icon: '☕' },
        { key: 'room', label: 'Phòng học', description: 'Phòng học thuận tiện', icon: '🏫' }
    ]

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
            console.log('Scheduling request:', { courses, prompt })

            // Job bất đồng bộ: Guardrail -> model -> SA -> review stats -> scheduler (CP-SAT)
            const result = await runJob(
                { type: 'schedule', courses, prompt },
                { onProgress: setJobProgress, signal: controller.signal }
            )
            console.log('Scheduling result:', result)

            const convertedSchedules = mapScheduleOptions(result)
            setNotices(scheduleNotices(result))
            // parsed_prompt (JSON v2, đã điền review) được lưu kèm lịch để xếp lại sau này
            setParsedPrompt(result.parsed_prompt || null)

            if (convertedSchedules.length > 0) {
                setOptimizedSchedules(convertedSchedules)
                message.success(`Đã tìm thấy ${convertedSchedules.length} phương án tối ưu`)
                setCurrentStep(3)
            } else {
                const reasons = scheduleNotices(result).infeasible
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
            label: 'Chọn từ danh sách',
            children: (
                <Card>
                    <CourseSelector onCourseSelect={handleCourseSelect} />
                </Card>
            )
        },
        {
            key: 'search',
            label: 'Tìm kiếm',
            children: (
                <Card>
                    <CourseSearch onCourseSelect={handleCourseSelect} />
                </Card>
            )
        }
    ]

    const getChipColor = (index) => {
        const colors = ['course-chip-red', 'course-chip-yellow', 'course-chip-navy']
        return colors[index % colors.length]
    }

    return (
        <div>
            <h1 style={{ color: 'var(--vku-navy)', fontWeight: 700 }}>Chọn Môn Học</h1>

            <Card style={{ marginTop: 24 }} className="vku-card">
                <Tabs items={tabItems} />
            </Card>

            <Card
                style={{ marginTop: 24 }}
                className="vku-card"
            >
                <div className="vku-card-header">
                    <CheckCircleOutlined style={{ fontSize: 24, color: 'var(--vku-red)' }} />
                    <h2 className="vku-card-title">Môn học đã chọn</h2>
                    <span className="vku-badge">{selectedCourses.length}</span>
                    {selectedCourses.length > 0 && (
                        <Button
                            danger
                            size="small"
                            onClick={handleClearAll}
                            style={{ marginLeft: 'auto' }}
                        >
                            Xóa tất cả
                        </Button>
                    )}
                </div>

                {selectedCourses.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <CheckCircleOutlined />
                        </div>
                        <div className="empty-state-title">Chưa chọn môn học nào</div>
                        <div className="empty-state-description">
                            Hãy chọn môn học từ danh sách hoặc tìm kiếm ở trên
                        </div>
                    </div>
                ) : (
                    <>
                        <div style={{ marginBottom: 24 }}>
                            {selectedCourses.map((course, index) => (
                                <span key={course.id} className={`course-chip ${getChipColor(index)}`}>
                                    {formatCourseName(course.courseName, course.subtopic)}
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<DeleteOutlined />}
                                        onClick={() => handleRemoveCourse(course.id)}
                                        style={{
                                            marginLeft: 8,
                                            color: 'inherit',
                                            minWidth: 'auto',
                                            padding: '0 4px'
                                        }}
                                    />
                                </span>
                            ))}
                        </div>

                        <List
                            dataSource={selectedCourses}
                            renderItem={(course, index) => (
                                <List.Item className="fade-in">
                                    <List.Item.Meta
                                        avatar={
                                            <div style={{
                                                width: 40,
                                                height: 40,
                                                borderRadius: '50%',
                                                background: index % 3 === 0 ? 'var(--vku-red)' :
                                                    index % 3 === 1 ? 'var(--vku-yellow)' :
                                                        'var(--vku-navy)',
                                                color: index % 3 === 1 ? 'var(--text-dark)' : 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontWeight: 700,
                                                fontSize: 16
                                            }}>
                                                {index + 1}
                                            </div>
                                        }
                                        title={<strong>{course.courseName}</strong>}
                                        description={
                                            <Space wrap>
                                                {course.subtopic && <Tag color="blue">{course.subtopic}</Tag>}
                                                <Tag>Lý thuyết: {course.theoryCredits || 0} TC</Tag>
                                                <Tag>Thực hành: {course.practicalCredits || 0} TC</Tag>
                                                <Tag color="green">Tổng: {course.totalCredits} TC</Tag>
                                            </Space>
                                        }
                                    />
                                </List.Item>
                            )}
                        />

                        <div className="action-buttons">
                            <Button
                                type="primary"
                                size="large"
                                icon={<ThunderboltOutlined />}
                                onClick={handleAutoSchedule}
                                className="btn-auto-schedule"
                            >
                                Xếp lịch tự động
                            </Button>
                            <Button
                                size="large"
                                icon={<EditOutlined />}
                                onClick={handleManualSchedule}
                                className="btn-manual-schedule"
                            >
                                Xếp lịch thủ công
                            </Button>
                        </div>
                    </>
                )}
            </Card>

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
                weights={weights}
                onWeightChange={handleWeightChange}
                weightConfigs={weightConfigs}
                optimizing={optimizing}
                jobProgress={jobProgress}
                onOptimize={handleOptimize}
                optimizedSchedules={optimizedSchedules}
                notices={notices}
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

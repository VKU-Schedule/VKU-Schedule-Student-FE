import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, List, Button, Empty, Tag, Space, Modal, Row, Col, message } from 'antd'
import { DeleteOutlined, EyeOutlined, CalendarOutlined } from '@ant-design/icons'
import { studentAPI } from '../services/api'
import { isDetachedError, useSchedulingJobs } from '../contexts/SchedulingJobsContext'
import { mapScheduleOptions, scheduleNotices, schedulingErrorMessage, toPinned, toSchedulingCourses } from '../utils/scheduleMapper'
import { useAuth } from '../contexts/AuthContext'
import MyScheduleCalendar from '../components/Schedule/MyScheduleCalendar'
import OptimizationModal from '../components/Schedule/OptimizationModal'
import EditScheduleModal from '../components/Schedule/EditScheduleModal'
import dayjs from 'dayjs'
import { getErrorMessage } from '../services/httpClient'

// User Service lưu parsedPrompt dạng chuỗi JSON nhưng nhận vào là object (Map): đổi lại trước khi gửi
const parsedPromptObject = (value) => {
    if (!value) return null
    if (typeof value !== 'string') return value
    try {
        return JSON.parse(value)
    } catch {
        return null
    }
}

const MySchedules = () => {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false)
    const [schedules, setSchedules] = useState([])
    const [selectedSchedule, setSelectedSchedule] = useState(null)
    const [modalVisible, setModalVisible] = useState(false)
    const [failedClasses, setFailedClasses] = useState([])
    const [showReplacements, setShowReplacements] = useState(false)
    const [replacementClasses, setReplacementClasses] = useState({})
    const [loadingReplacements, setLoadingReplacements] = useState(false)
    const [selectedReplacements, setSelectedReplacements] = useState({})
    const [optimizationModalVisible, setOptimizationModalVisible] = useState(false)
    const [optimizationPrompt, setOptimizationPrompt] = useState('')
    const [optimizedSchedules, setOptimizedSchedules] = useState([])
    const [selectedOptimizedSchedule, setSelectedOptimizedSchedule] = useState(null)
    const [optimizing, setOptimizing] = useState(false)
    const [optimizationNotices, setOptimizationNotices] = useState(null)
    const [optimizedParsedPrompt, setOptimizedParsedPrompt] = useState(null) // parsed_prompt của lần xếp lại
    const [jobProgress, setJobProgress] = useState(null) // trạng thái job xếp lại đang chờ
    const { runJob } = useSchedulingJobs()
    // Huỷ việc chờ job khi đóng modal / rời trang (job vẫn chạy, xong sẽ có thông báo)
    const jobAbortRef = useRef(null)
    const detachJob = () => {
        jobAbortRef.current?.abort()
        jobAbortRef.current = null
    }
    useEffect(() => detachJob, [])

    useEffect(() => {
        if (user) {
            loadSchedules()
        }
    }, [user])

    const loadSchedules = async () => {
        setLoading(true)
        try {
            console.log('Loading schedules for user:', user.id)
            const response = await studentAPI.getMySchedules(user.id, null)
            console.log('Schedules loaded:', response.data)
            setSchedules(response.data)
            // Auto-select first schedule
            if (response.data.length > 0 && !selectedSchedule) {
                handleSelectSchedule(response.data[0])
            }
        } catch (error) {
            console.error('Error loading schedules:', error.response || error)
            message.error('Không thể tải lịch học: ' + getErrorMessage(error))
        } finally {
            setLoading(false)
        }
    }

    const handleSelectSchedule = (schedule) => {
        try {
            const parsedSchedule = JSON.parse(schedule.schedule)
            // Add unique keys to each schedule item if not present
            const scheduleDataWithKeys = parsedSchedule.map((item, index) => ({
                ...item,
                uniqueKey: item.id || `${item.courseName}-${item.classNumber}-${item.dayOfWeek}-${item.periods}-${index}`
            }))
            setSelectedSchedule({
                ...schedule,
                scheduleData: scheduleDataWithKeys
            })
            setFailedClasses([])
            setShowReplacements(false)
            setReplacementClasses({})
            setSelectedReplacements({})
        } catch (error) {
            message.error('Không thể hiển thị lịch học')
            console.error(error)
        }
    }

    const handleOpenEditModal = () => {
        if (!selectedSchedule) {
            message.warning('Vui lòng chọn một lịch học')
            return
        }
        setModalVisible(true)
    }

    const handleDeleteSchedule = async (scheduleId) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: 'Bạn có chắc chắn muốn xóa lịch học này?',
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: async () => {
                try {
                    await studentAPI.deleteSchedule(scheduleId)
                    message.success('Đã xóa lịch học')
                    if (selectedSchedule?.id === scheduleId) {
                        setSelectedSchedule(null)
                    }
                    loadSchedules()
                } catch (error) {
                    message.error('Không thể xóa lịch học')
                    console.error(error)
                }
            }
        })
    }

    const handleToggleFailedClass = (uniqueKey) => {
        setFailedClasses(prev => {
            if (prev.includes(uniqueKey)) {
                return prev.filter(key => key !== uniqueKey)
            } else {
                return [...prev, uniqueKey]
            }
        })
    }

    const handleLoadReplacements = async () => {
        if (failedClasses.length === 0) {
            message.warning('Vui lòng chọn ít nhất một lớp bị lỗi')
            return
        }

        const failedClassesData = selectedSchedule.scheduleData.filter(
            s => failedClasses.includes(s.uniqueKey)
        )

        const failedCourseNames = [...new Set(failedClassesData.map(s => s.courseName))]

        setLoadingReplacements(true)
        try {
            const allReplacementsPromises = failedCourseNames.map(courseName => {
                const failedClass = failedClassesData.find(c => c.courseName === courseName)
                return studentAPI.getSchedulesByCourse(courseName, failedClass?.subtopic)
            })
            const results = await Promise.all(allReplacementsPromises)

            // Group by course name
            const groupedReplacements = {}
            results.forEach((result, index) => {
                const courseName = failedCourseNames[index]
                groupedReplacements[courseName] = result.data
            })

            setReplacementClasses(groupedReplacements)
            setShowReplacements(true)

            // Initialize selected replacements
            const initialSelections = {}
            failedClassesData.forEach(failedClass => {
                initialSelections[failedClass.uniqueKey] = null
            })
            setSelectedReplacements(initialSelections)

            message.success(`Đã load lớp thay thế cho ${failedCourseNames.length} môn`)
        } catch (error) {
            message.error('Không thể tải lớp thay thế')
            console.error(error)
        } finally {
            setLoadingReplacements(false)
        }
    }

    const handleSelectReplacement = (failedClassId, replacementClass) => {
        setSelectedReplacements(prev => ({
            ...prev,
            [failedClassId]: replacementClass
        }))
    }

    const handleSaveNewSchedule = async () => {
        // Check if all failed classes have replacements
        const allSelected = failedClasses.every(key => selectedReplacements[key])

        if (!allSelected) {
            message.warning('Vui lòng chọn lớp thay thế cho tất cả các lớp bị lỗi')
            return
        }

        // Build new schedule
        const newScheduleData = selectedSchedule.scheduleData.filter(
            s => !failedClasses.includes(s.uniqueKey)
        )

        // Add replacement classes
        failedClasses.forEach(failedKey => {
            const replacement = selectedReplacements[failedKey]
            if (replacement) {
                newScheduleData.push(replacement)
            }
        })

        try {
            setLoading(true)

            // Prepare data for API - no need for semesterId when updating
            const updateData = {
                userId: user.id,
                semesterId: null, // Not needed for update
                schedules: newScheduleData.map(s => ({
                    courseName: s.courseName,
                    classNumber: s.classNumber,
                    language: s.language,
                    major: s.major,
                    classGroup: s.classGroup,
                    subtopic: s.subtopic,
                    instructor: s.instructor,
                    dayOfWeek: s.dayOfWeek,
                    periods: s.periods,
                    location: s.location,
                    roomNumber: s.roomNumber,
                    weeks: s.weeks,
                    capacity: s.capacity
                })),
                prompt: selectedSchedule.prompt, // Keep original prompt
                parsedPrompt: parsedPromptObject(selectedSchedule.parsedPrompt) // Keep original parsedPrompt
            }

            // Update existing schedule instead of creating new one
            await studentAPI.updateSchedule(selectedSchedule.id, updateData)

            // Update selectedSchedule with new data immediately
            const newScheduleDataWithKeys = newScheduleData.map((item, index) => ({
                ...item,
                uniqueKey: item.id || `${item.courseName}-${item.classNumber}-${item.dayOfWeek}-${item.periods}-${index}`
            }))

            setSelectedSchedule({
                ...selectedSchedule,
                scheduleData: newScheduleDataWithKeys
            })

            message.success('Đã cập nhật lịch thành công!')
            setModalVisible(false)
            setFailedClasses([])
            setShowReplacements(false)

            // Reload schedules in background
            loadSchedules()
        } catch (error) {
            message.error('Không thể lưu lịch mới')
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const handleAutoReschedule = async () => {
        if (failedClasses.length === 0) {
            message.warning('Vui lòng chọn ít nhất một lớp bị lỗi')
            return
        }

        // Get saved ORIGINAL prompt from schedule (not parsedPrompt JSON)
        const savedPrompt = selectedSchedule.prompt || 'Tối ưu hóa lịch học với ít ngày học nhất, tránh trùng lịch'

        // Open optimization modal with saved prompt
        setOptimizedSchedules([])
        setOptimizationNotices(null)
        setOptimizedParsedPrompt(null)
        setOptimizationModalVisible(true)
        setOptimizationPrompt(savedPrompt)
    }

    const handleReschedule = async () => {
        if (!optimizationPrompt.trim()) {
            message.warning('Vui lòng nhập yêu cầu tối ưu hóa')
            return
        }

        detachJob()
        const controller = new AbortController()
        jobAbortRef.current = controller
        try {
            setOptimizing(true)
            setJobProgress(null)

            // Lớp đăng ký thành công được ghim; các môn có lớp thất bại được xếp lại
            const successfulClasses = selectedSchedule.scheduleData.filter(
                s => !failedClasses.includes(s.uniqueKey)
            )
            const failedCourseKeys = new Set(selectedSchedule.scheduleData
                .filter(s => failedClasses.includes(s.uniqueKey))
                .map(s => s.courseName))
            const pinned = toPinned(successfulClasses.filter(s => !failedCourseKeys.has(s.courseName)))

            // Prompt không đổi -> dùng lại parsedPrompt đã lưu (bỏ qua Guardrail + model)
            const originalPrompt = selectedSchedule.prompt || ''
            const promptChanged = optimizationPrompt.trim() !== originalPrompt.trim()
            let preferences = null
            if (!promptChanged && selectedSchedule.parsedPrompt) {
                preferences = selectedSchedule.parsedPrompt
                if (typeof preferences === 'string') {
                    try {
                        preferences = JSON.parse(preferences)
                    } catch (e) {
                        console.error('Failed to parse parsedPrompt:', e)
                        preferences = null
                    }
                }
            }

            const body = {
                type: 'reschedule',
                courses: toSchedulingCourses(selectedSchedule.scheduleData),
                pinned,
                prompt: optimizationPrompt,
                ...(preferences && Object.keys(preferences).length > 0 && { preferences })
            }
            console.log('Reschedule request:', body)

            const result = await runJob(body, { onProgress: setJobProgress, signal: controller.signal })
            console.log('Reschedule result:', result)

            // Kết quả đã gồm cả lớp được ghim -> là lịch hoàn chỉnh
            const convertedSchedules = mapScheduleOptions(result)
            setOptimizationNotices(scheduleNotices(result))
            setOptimizedParsedPrompt(result.parsed_prompt || null)

            if (convertedSchedules.length > 0) {
                setOptimizedSchedules(convertedSchedules)
                message.success(`Đã tìm thấy ${convertedSchedules.length} phương án tối ưu`)
            } else {
                const reasons = scheduleNotices(result).infeasible
                message.warning(reasons.length ? `Không tìm thấy phương án: ${reasons.join('; ')}` : 'Không tìm thấy phương án tối ưu nào')
            }
        } catch (error) {
            if (isDetachedError(error)) return // đã đóng modal / rời trang
            console.error('Optimization error:', error)
            message.error({ content: 'Không thể xếp lịch tự động: ' + schedulingErrorMessage(error), duration: 8 })
        } finally {
            if (jobAbortRef.current === controller) jobAbortRef.current = null
            if (!controller.signal.aborted) setOptimizing(false)
        }
    }

    const handleSelectOptimizedSchedule = (schedule) => {
        setSelectedOptimizedSchedule(schedule)
    }

    const handleApplyOptimizedSchedule = async () => {
        if (!selectedOptimizedSchedule) {
            message.warning('Vui lòng chọn một phương án tối ưu')
            return
        }

        try {
            setLoading(true)

            // Phương án xếp lại đã là lịch hoàn chỉnh (gồm cả lớp được ghim)
            const newScheduleData = selectedOptimizedSchedule.scheduleData

            // Lưu parsed_prompt mà API đã dùng (JSON v2 đã điền review) để lần sau xếp lại không cần chạy model
            const newParsedPrompt = parsedPromptObject(optimizedParsedPrompt || selectedSchedule.parsedPrompt)

            // Update schedule
            const updateData = {
                userId: user.id,
                semesterId: null,
                schedules: newScheduleData.map(s => ({
                    courseName: s.courseName,
                    classNumber: s.classNumber,
                    language: s.language,
                    major: s.major,
                    classGroup: s.classGroup,
                    subtopic: s.subtopic,
                    instructor: s.instructor,
                    dayOfWeek: s.dayOfWeek,
                    periods: s.periods,
                    location: s.location,
                    roomNumber: s.roomNumber,
                    weeks: s.weeks,
                    capacity: s.capacity
                })),
                prompt: optimizationPrompt, // Save new prompt text
                parsedPrompt: newParsedPrompt
            }

            await studentAPI.updateSchedule(selectedSchedule.id, updateData)

            // Update UI
            const newScheduleDataWithKeys = newScheduleData.map((item, index) => ({
                ...item,
                uniqueKey: item.uniqueKey || `${item.courseName}-${item.classNumber}-${item.dayOfWeek}-${item.periods}-${index}`
            }))

            setSelectedSchedule({
                ...selectedSchedule,
                scheduleData: newScheduleDataWithKeys,
                prompt: optimizationPrompt,
                parsedPrompt: newParsedPrompt
            })

            message.success('Đã áp dụng lịch tối ưu thành công!')

            // Close modals and reset state
            setOptimizationModalVisible(false)
            setModalVisible(false)
            setFailedClasses([])
            setOptimizedSchedules([])
            setOptimizationNotices(null)
            setSelectedOptimizedSchedule(null)

            // Reload schedules
            loadSchedules()
        } catch (error) {
            console.error('Apply optimization error:', error)
            message.error('Không thể áp dụng lịch tối ưu')
        } finally {
            setLoading(false)
        }
    }

    // Get preview schedule (successful + selected replacements)
    const getPreviewSchedule = () => {
        if (!selectedSchedule) return []

        const successful = selectedSchedule.scheduleData.filter(
            s => !failedClasses.includes(s.uniqueKey)
        )

        const replacements = Object.values(selectedReplacements).filter(Boolean)

        return [...successful, ...replacements]
    }

    return (
        <div>
            <h1 style={{ color: 'var(--vku-navy)', fontWeight: 700 }}>Lịch Học Của Tôi</h1>

            {schedules.length === 0 ? (
                <Card style={{ marginTop: 24 }} className="vku-card">
                    <Empty
                        description="Chưa có lịch học nào được lưu"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                    >
                        <Button type="primary" onClick={() => navigate('/select-courses')}>
                            Bắt đầu xếp lịch
                        </Button>
                    </Empty>
                </Card>
            ) : (
                // Màn rộng: danh sách bên trái, lịch bên phải; màn hẹp: danh sách ở trên, lịch ở dưới
                <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                    {/* Left: Schedule List */}
                    <Col xs={24} xl={6}>
                        <Card
                            style={{ height: '100%' }}
                            className="vku-card"
                            title="Danh sách lịch học"
                        >
                            <List
                                loading={loading}
                                dataSource={schedules}
                                renderItem={(schedule) => (
                                    <List.Item
                                        style={{
                                            cursor: 'pointer',
                                            background: selectedSchedule?.id === schedule.id ? '#e6f7ff' : 'transparent',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            marginBottom: '8px',
                                            border: selectedSchedule?.id === schedule.id ? '2px solid #1890ff' : '1px solid #f0f0f0'
                                        }}
                                        onClick={() => handleSelectSchedule(schedule)}
                                    >
                                        <List.Item.Meta
                                            avatar={<CalendarOutlined style={{ fontSize: 24, color: 'var(--vku-red)' }} />}
                                            title={
                                                <Space direction="vertical" size={2}>
                                                    <span style={{ fontSize: 14, fontWeight: 600 }}>
                                                        {schedule.semesterName}
                                                    </span>
                                                    <Tag color="blue" style={{ fontSize: 11 }}>
                                                        {schedule.academicYear}
                                                    </Tag>
                                                </Space>
                                            }
                                            description={
                                                <div style={{ fontSize: 12 }}>
                                                    <div>{dayjs(schedule.createdAt).format('DD/MM/YYYY')}</div>
                                                    {schedule.parsedPrompt && (
                                                        <div style={{
                                                            marginTop: 4,
                                                            color: '#8c8c8c',
                                                            fontStyle: 'italic',
                                                            fontSize: 11,
                                                            maxWidth: '100%',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap'
                                                        }}>
                                                            <span style={{ color: '#52c41a', fontWeight: 500 }}>✓</span> Tối ưu hóa
                                                        </div>
                                                    )}
                                                </div>
                                            }
                                        />
                                    </List.Item>
                                )}
                            />
                        </Card>
                    </Col>

                    {/* Right: Calendar View */}
                    <Col xs={24} xl={18}>
                        <Card
                            className="vku-card"
                            title={
                                selectedSchedule ? (
                                    <Space>
                                        <span>Lịch học {selectedSchedule.semesterName}</span>
                                        <Tag color="blue">{selectedSchedule.academicYear}</Tag>
                                        {selectedSchedule.parsedPrompt && (
                                            <Tag color="purple">Tự động</Tag>
                                        )}
                                    </Space>
                                ) : 'Chọn lịch học để xem'
                            }
                            extra={
                                selectedSchedule && (
                                    <Space>
                                        <Button
                                            type="primary"
                                            icon={<EyeOutlined />}
                                            onClick={handleOpenEditModal}
                                        >
                                            Sửa lỗi đăng ký
                                        </Button>
                                        <Button
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleDeleteSchedule(selectedSchedule.id)}
                                        >
                                            Xóa
                                        </Button>
                                    </Space>
                                )
                            }
                        >
                            {selectedSchedule ? (
                                <MyScheduleCalendar
                                    schedules={selectedSchedule.scheduleData}
                                    failedClasses={[]}
                                />
                            ) : (
                                <Empty description="Chọn một lịch học từ danh sách bên trái" />
                            )}
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Optimization Modal (Scheduling Service, CP-SAT) */}
            <OptimizationModal
                visible={optimizationModalVisible}
                onCancel={() => {
                    if (optimizing) message.info('Xếp lại vẫn chạy nền, kết quả sẽ nằm trong Lịch sử xếp lịch')
                    detachJob()
                    setOptimizing(false)
                    setOptimizationModalVisible(false)
                    setOptimizedSchedules([])
                    setOptimizationNotices(null)
                    setSelectedOptimizedSchedule(null)
                }}
                optimizing={optimizing}
                jobProgress={jobProgress}
                optimizedSchedules={optimizedSchedules}
                notices={optimizationNotices}
                selectedOptimizedSchedule={selectedOptimizedSchedule}
                onSelectOptimizedSchedule={handleSelectOptimizedSchedule}
                onApplyOptimizedSchedule={handleApplyOptimizedSchedule}
                onOptimize={handleReschedule}
                optimizationPrompt={optimizationPrompt}
                onPromptChange={setOptimizationPrompt}
                failedClasses={failedClasses}
                selectedSchedule={selectedSchedule}
            />

            {/* Edit Schedule Modal */}
            <EditScheduleModal
                visible={modalVisible}
                onCancel={() => {
                    setModalVisible(false)
                    setFailedClasses([])
                    setShowReplacements(false)
                }}
                selectedSchedule={selectedSchedule}
                failedClasses={failedClasses}
                onToggleFailedClass={handleToggleFailedClass}
                showReplacements={showReplacements}
                onShowReplacements={handleLoadReplacements}
                onBackToSelection={() => setShowReplacements(false)}
                replacementClasses={replacementClasses}
                selectedReplacements={selectedReplacements}
                onSelectReplacement={handleSelectReplacement}
                onSaveNewSchedule={handleSaveNewSchedule}
                loadingReplacements={loadingReplacements}
                onAutoReschedule={handleAutoReschedule}
                previewSchedule={getPreviewSchedule()}
            />
        </div>
    )
}

export default MySchedules

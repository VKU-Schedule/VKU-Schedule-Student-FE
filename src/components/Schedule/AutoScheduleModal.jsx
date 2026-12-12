import { Modal, Button, Space, Steps, Tag, List } from 'antd'
import { ScheduleOutlined, ArrowLeftOutlined, ArrowRightOutlined, CheckCircleOutlined } from '@ant-design/icons'
import MyScheduleCalendar from './MyScheduleCalendar'
import PromptAnalysis from './PromptAnalysis'
import JobProgress from './JobProgress'
import PreferencesStep from './PreferencesStep'
import WeightsStep from './WeightsStep'

const { Step } = Steps

const AutoScheduleModal = ({
    visible,
    onCancel,
    currentStep,
    onPrev,
    onNext,
    selectedCourses,
    prompt,
    onPromptChange,
    onInsertTemplate,
    useReviews,
    onUseReviewsChange,
    weights,
    onWeightChange,
    onResetWeights,
    optimizing,
    jobProgress,
    onOptimize,
    optimizedSchedules,
    analysis,
    selectedScheduleIndex,
    onSelectSchedule,
    onSave
}) => {
    const renderPreferences = () => (
        <PreferencesStep
            selectedCourses={selectedCourses}
            prompt={prompt}
            onPromptChange={onPromptChange}
            onInsertTemplate={onInsertTemplate}
            useReviews={useReviews}
            onUseReviewsChange={onUseReviewsChange}
        />
    )

    const renderWeights = () => (
        <WeightsStep weights={weights} onWeightChange={onWeightChange} onResetWeights={onResetWeights} />
    )

    const renderOptimizing = () => (
        <JobProgress
            job={jobProgress}
            extra={`Đang tìm phương án tối ưu cho ${selectedCourses.length} môn học`}
        />
    )

    const renderResults = () => (
        <div>
            <div style={{ marginBottom: 16 }}>
                <strong>Tìm thấy {optimizedSchedules.length} phương án tối ưu</strong>
                <div style={{ color: '#888', fontSize: 12 }}>Điểm phạt càng thấp thì lịch càng khớp yêu cầu</div>
            </div>

            <PromptAnalysis
                analysis={analysis}
                violations={selectedScheduleIndex !== null ? optimizedSchedules[selectedScheduleIndex]?.violations : undefined}
            />

            <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 16 }}>
                <List
                    dataSource={optimizedSchedules}
                    renderItem={(schedule, index) => (
                        <List.Item
                            style={{
                                cursor: 'pointer',
                                background: selectedScheduleIndex === index ? '#e6f7ff' : 'transparent',
                                padding: 16,
                                borderRadius: 8,
                                marginBottom: 8,
                                border: selectedScheduleIndex === index ? '2px solid #1890ff' : '1px solid #f0f0f0'
                            }}
                            onClick={() => onSelectSchedule(index)}
                        >
                            <List.Item.Meta
                                title={
                                    <Space>
                                        <span>Phương án {index + 1}</span>
                                        <Tag color="blue">Điểm phạt: {schedule.score}</Tag>
                                        {schedule.hardViolations > 0 && <Tag color="red">Vi phạm {schedule.hardViolations} ràng buộc bắt buộc</Tag>}
                                        {selectedScheduleIndex === index && (
                                            <Tag color="success" icon={<CheckCircleOutlined />}>Đã chọn</Tag>
                                        )}
                                    </Space>
                                }
                                description={
                                    <Space split="|">
                                        <span>{schedule.totalClasses} lớp học</span>
                                        <span>{schedule.daysPerWeek} ngày/tuần</span>
                                        <span>{schedule.subjects.length} môn</span>
                                    </Space>
                                }
                            />
                        </List.Item>
                    )}
                />
            </div>

            {selectedScheduleIndex !== null && (
                <div>
                    <strong style={{ display: 'block', marginBottom: 8 }}>Xem trước lịch học:</strong>
                    <MyScheduleCalendar
                        schedules={optimizedSchedules[selectedScheduleIndex].scheduleData}
                        failedClasses={[]}
                    />
                </div>
            )}
        </div>
    )

    const renderStepContent = () => {
        switch (currentStep) {
            case 0:
                return renderPreferences()
            case 1:
                return renderWeights()
            case 2:
                return renderOptimizing()
            case 3:
                return renderResults()
            default:
                return null
        }
    }

    return (
        <Modal
            title={
                <Space>
                    <ScheduleOutlined style={{ color: '#ff4d4f' }} />
                    <span>Xếp lịch tự động</span>
                </Space>
            }
            open={visible}
            onCancel={onCancel}
            width={1000}
            footer={
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Button
                        icon={<ArrowLeftOutlined />}
                        onClick={onPrev}
                        disabled={currentStep === 0 || currentStep === 2}
                    >
                        Quay lại
                    </Button>

                    <Space>
                        {currentStep < 1 && (
                            <Button
                                type="primary"
                                icon={<ArrowRightOutlined />}
                                onClick={onNext}
                            >
                                Tiếp theo
                            </Button>
                        )}

                        {currentStep === 1 && (
                            <Button
                                type="primary"
                                danger
                                icon={<ScheduleOutlined />}
                                onClick={onOptimize}
                                loading={optimizing}
                            >
                                Bắt đầu xếp lịch
                            </Button>
                        )}

                        {currentStep === 3 && (
                            <Button
                                type="primary"
                                icon={<CheckCircleOutlined />}
                                onClick={onSave}
                                disabled={selectedScheduleIndex === null}
                            >
                                Lưu lịch học
                            </Button>
                        )}
                    </Space>
                </Space>
            }
        >
            <Steps current={currentStep} style={{ marginBottom: 24 }}>
                <Step title="Nhập sở thích" />
                <Step title="Cấu hình trọng số" />
                <Step title="Tối ưu hóa" />
                <Step title="Kết quả" />
            </Steps>

            {renderStepContent()}
        </Modal>
    )
}

export default AutoScheduleModal

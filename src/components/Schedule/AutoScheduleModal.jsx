import { Modal, Button, Space, Steps, Tag, Row, Col, Slider, Input, Alert } from 'antd'
import { ScheduleOutlined, ArrowLeftOutlined, ArrowRightOutlined, CheckCircleOutlined, UndoOutlined } from '@ant-design/icons'
import MyScheduleCalendar from './MyScheduleCalendar'
import PromptAnalysis from './PromptAnalysis'
import ConstraintGuide from './ConstraintGuide'
import JobProgress from './JobProgress'
import ReviewFilterOption from './ReviewFilterOption'
import { DEFAULT_GROUP_WEIGHTS, MAX_WEIGHT, MIN_WEIGHT, WEIGHT_GROUPS } from '../../constants/cpsatWeights'
import { formatCourseName } from '../../utils/courseUtils'
import './AutoScheduleModal.css'

const { Step } = Steps
const { TextArea } = Input

const AutoScheduleModal = ({
    visible,
    onCancel,
    currentStep,
    onPrev,
    onNext,
    selectedCourses,
    prompt,
    onPromptChange,
    promptTemplates,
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
        <Row gutter={[20, 16]}>
            <Col xs={24} lg={14}>
                <div className="asm-block">
                    <div className="asm-label">Môn học đã chọn ({selectedCourses.length})</div>
                    <div className="asm-courses">
                        {selectedCourses.map((course) => (
                            <span key={course.id} className="course-chip">
                                {formatCourseName(course.courseName, course.subtopic)}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="asm-block">
                    <div className="asm-label" id="asm-templates">Câu mẫu</div>
                    <div className="asm-templates" role="group" aria-labelledby="asm-templates">
                        {promptTemplates.map((template, index) => (
                            <Button key={index} size="small" onClick={() => onInsertTemplate(template.text)}>
                                + {template.label}
                            </Button>
                        ))}
                    </div>
                </div>

                <label className="asm-label" htmlFor="asm-prompt">Yêu cầu của bạn</label>
                <TextArea
                    id="asm-prompt"
                    rows={8}
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    placeholder="Ví dụ: Tôi thích học buổi sáng, không học thứ sáu, tránh các giảng viên Nguyễn Văn A..."
                    maxLength={500}
                    showCount
                />
                <p className="asm-help">
                    Viết bằng tiếng Việt bình thường. Khung bên cạnh liệt kê các yêu cầu hệ thống hiểu được; bấm một câu ví dụ để thêm vào.
                </p>

                <ReviewFilterOption checked={useReviews} onChange={onUseReviewsChange} style={{ marginTop: 12 }} />
            </Col>
            <Col xs={24} lg={10}>
                <ConstraintGuide onInsertExample={onInsertTemplate} maxHeight={360} />
            </Col>
        </Row>
    )

    const changedCount = WEIGHT_GROUPS.filter(group => weights[group.key] !== DEFAULT_GROUP_WEIGHTS[group.key]).length

    const renderWeights = () => (
        <div>
            <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message="Mức ưu tiên của từng loại yêu cầu"
                description={
                    <div style={{ fontSize: 13 }}>
                        Mỗi yêu cầu không được đáp ứng bị phạt <strong>trọng số × mức vi phạm</strong>; lịch có tổng điểm phạt thấp nhất được chọn.
                        Mặc định là trọng số hệ thống đang dùng. Trọng số chỉ áp dụng cho yêu cầu bạn đã viết ở bước 1;
                        yêu cầu &quot;rất quan trọng&quot; được nhân đôi, yêu cầu &quot;bắt buộc&quot; luôn được ưu tiên hơn mọi trọng số.
                    </div>
                }
            />

            <div className="asm-weights-bar">
                <span className="asm-muted">
                    Thang {MIN_WEIGHT}–{MAX_WEIGHT}, càng cao càng quan trọng
                    {changedCount > 0 && <Tag color="orange" style={{ marginLeft: 8 }}>Đã chỉnh {changedCount} nhóm</Tag>}
                </span>
                <Button size="small" icon={<UndoOutlined />} onClick={onResetWeights} disabled={changedCount === 0}>
                    Khôi phục mặc định
                </Button>
            </div>

            <div className="asm-weights">
                {WEIGHT_GROUPS.map(group => {
                    const value = weights[group.key]
                    const changed = value !== group.default
                    return (
                        <div key={group.key} className={changed ? 'asm-weight is-changed' : 'asm-weight'}>
                            <div className="asm-weight__head">
                                <div className="asm-weight__text">
                                    <div className="asm-weight__label" id={`w-${group.key}`}>{group.label}</div>
                                    <div className="asm-weight__desc">{group.description}</div>
                                </div>
                                <span className="asm-weight__value" aria-hidden="true">{value}</span>
                            </div>
                            <Slider
                                min={MIN_WEIGHT}
                                max={MAX_WEIGHT}
                                marks={{
                                    [MIN_WEIGHT]: String(MIN_WEIGHT),
                                    [group.default]: { label: <span className="asm-weight__default">Mặc định</span> },
                                    [MAX_WEIGHT]: String(MAX_WEIGHT)
                                }}
                                value={value}
                                onChange={(next) => onWeightChange(group.key, next)}
                                aria-labelledby={`w-${group.key}`}
                                style={{ margin: '10px 6px 18px' }}
                            />
                        </div>
                    )
                })}
            </div>
        </div>
    )

    const renderOptimizing = () => (
        <JobProgress
            job={jobProgress}
            extra={`Đang tìm phương án tối ưu cho ${selectedCourses.length} môn học`}
        />
    )

    const renderResults = () => (
        <div>
            <div className="asm-block">
                <strong>Tìm thấy {optimizedSchedules.length} phương án</strong>
                <div className="asm-muted">Điểm phạt càng thấp thì lịch càng khớp yêu cầu</div>
            </div>

            <PromptAnalysis
                analysis={analysis}
                violations={selectedScheduleIndex !== null ? optimizedSchedules[selectedScheduleIndex]?.violations : undefined}
            />

            <div className="asm-options" role="listbox" aria-label="Các phương án">
                {optimizedSchedules.map((schedule, index) => {
                    const selected = selectedScheduleIndex === index
                    return (
                        <div
                            key={index}
                            role="option"
                            tabIndex={0}
                            aria-selected={selected}
                            className={selected ? 'asm-option is-selected' : 'asm-option'}
                            onClick={() => onSelectSchedule(index)}
                            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelectSchedule(index)}
                        >
                            <div className="asm-option__title">
                                <span>Phương án {index + 1}</span>
                                <Tag>Điểm phạt: {schedule.score}</Tag>
                                {schedule.hardViolations > 0 && <Tag color="red">Vi phạm {schedule.hardViolations} ràng buộc bắt buộc</Tag>}
                                {selected && <Tag color="green" icon={<CheckCircleOutlined />}>Đã chọn</Tag>}
                            </div>
                            <div className="asm-muted">
                                {schedule.totalClasses} lớp học · {schedule.daysPerWeek} ngày/tuần · {schedule.subjects.length} môn
                            </div>
                        </div>
                    )
                })}
            </div>

            {selectedScheduleIndex !== null && (
                <div>
                    <div className="asm-label">Xem trước lịch học</div>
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
            title="Xếp lịch tự động"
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
                <Step title="Đang xếp" />
                <Step title="Kết quả" />
            </Steps>

            {renderStepContent()}
        </Modal>
    )
}

export default AutoScheduleModal

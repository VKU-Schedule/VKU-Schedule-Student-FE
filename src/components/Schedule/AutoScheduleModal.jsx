import { Modal, Button, Space, Steps, Tag, Row, Col, Card, Slider, List, Input, Alert } from 'antd'
import { ScheduleOutlined, ArrowLeftOutlined, ArrowRightOutlined, CheckCircleOutlined, UndoOutlined } from '@ant-design/icons'
import MyScheduleCalendar from './MyScheduleCalendar'
import PromptAnalysis from './PromptAnalysis'
import ConstraintGuide from './ConstraintGuide'
import JobProgress from './JobProgress'
import ReviewFilterOption from './ReviewFilterOption'
import { DEFAULT_GROUP_WEIGHTS, MAX_WEIGHT, MIN_WEIGHT, WEIGHT_GROUPS } from '../../constants/cpsatWeights'
import { formatCourseName } from '../../utils/courseUtils'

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
                <div style={{ marginBottom: 16 }}>
                    <strong>Môn học đã chọn ({selectedCourses.length}):</strong>
                    <div style={{ marginTop: 8 }}>
                        <Space wrap>
                            {selectedCourses.map((course) => (
                                <Tag key={course.id} color="blue">
                                    {formatCourseName(course.courseName, course.subtopic)}
                                </Tag>
                            ))}
                        </Space>
                    </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                    <strong>Mẫu gợi ý:</strong>
                    <div style={{ marginTop: 8 }}>
                        <Space wrap>
                            {promptTemplates.map((template, index) => (
                                <Tag
                                    key={index}
                                    color="gold"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => onInsertTemplate(template.text)}
                                >
                                    {template.label}
                                </Tag>
                            ))}
                        </Space>
                    </div>
                </div>

                <TextArea
                    rows={8}
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    placeholder="Ví dụ: Tôi thích học buổi sáng, không học thứ sáu, tránh các giảng viên Nguyễn Văn A..."
                    maxLength={500}
                    showCount
                />

                <div style={{ marginTop: 16, color: 'var(--text-medium)', fontSize: 13 }}>
                    Mô tả sở thích của bạn bằng tiếng Việt tự nhiên. Xem bên cạnh những yêu cầu hệ thống hiểu được; bấm một câu ví dụ để thêm vào.
                </div>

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
                message="Trọng số cho bộ tối ưu CP-SAT"
                description={
                    <div style={{ fontSize: 13 }}>
                        Mỗi yêu cầu không được đáp ứng bị phạt <strong>trọng số × mức vi phạm</strong>; lịch có tổng điểm phạt thấp nhất được chọn.
                        Mặc định là trọng số hệ thống đang dùng. Trọng số chỉ áp dụng cho yêu cầu bạn đã viết ở bước 1;
                        yêu cầu &quot;rất quan trọng&quot; được nhân đôi, yêu cầu &quot;bắt buộc&quot; luôn được ưu tiên hơn mọi trọng số.
                    </div>
                }
            />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ color: '#666' }}>
                    Thang {MIN_WEIGHT}–{MAX_WEIGHT}, càng cao càng quan trọng
                    {changedCount > 0 && <Tag color="orange" style={{ marginLeft: 8 }}>Đã chỉnh {changedCount} nhóm</Tag>}
                </span>
                <Button size="small" icon={<UndoOutlined />} onClick={onResetWeights} disabled={changedCount === 0}>
                    Khôi phục mặc định
                </Button>
            </div>

            <Row gutter={[12, 12]}>
                {WEIGHT_GROUPS.map(group => {
                    const value = weights[group.key]
                    const changed = value !== group.default
                    const GroupIcon = group.icon
                    return (
                        <Col xs={24} md={12} key={group.key}>
                            <Card size="small" style={{ height: '100%', borderColor: changed ? '#ffbb96' : undefined }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <GroupIcon aria-hidden="true" style={{ fontSize: 18, color: 'var(--vku-navy)' }} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 600 }}>{group.label}</div>
                                        <div style={{ fontSize: 12, color: '#888' }}>{group.description}</div>
                                    </div>
                                    <div style={{
                                        width: 34,
                                        height: 34,
                                        flexShrink: 0,
                                        borderRadius: 4,
                                        background: changed ? 'var(--vku-red)' : '#f0f0f0',
                                        color: changed ? 'white' : '#555',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 'bold',
                                        fontSize: 16
                                    }}>
                                        {value}
                                    </div>
                                </div>
                                <Slider
                                    min={MIN_WEIGHT}
                                    max={MAX_WEIGHT}
                                    marks={{
                                        [MIN_WEIGHT]: String(MIN_WEIGHT),
                                        [group.default]: { label: <span style={{ fontSize: 11, color: '#1677ff' }}>Mặc định</span> },
                                        [MAX_WEIGHT]: String(MAX_WEIGHT)
                                    }}
                                    value={value}
                                    onChange={(next) => onWeightChange(group.key, next)}
                                    style={{ margin: '10px 6px 18px' }}
                                />
                            </Card>
                        </Col>
                    )
                })}
            </Row>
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
                    <ScheduleOutlined aria-hidden="true" style={{ color: 'var(--vku-red)' }} />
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

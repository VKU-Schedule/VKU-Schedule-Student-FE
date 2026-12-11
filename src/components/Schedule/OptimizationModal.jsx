import { Modal, Button, Space, Alert, Input, Tag, List, Card, Empty, Row, Col } from 'antd'
import { ScheduleOutlined } from '@ant-design/icons'
import MyScheduleCalendar from './MyScheduleCalendar'
import PromptAnalysis from './PromptAnalysis'
import ConstraintGuide from './ConstraintGuide'
import JobProgress from './JobProgress'
import ReviewFilterOption from './ReviewFilterOption'

const OptimizationModal = ({
    visible,
    onCancel,
    optimizing,
    jobProgress,
    optimizedSchedules,
    analysis,
    selectedOptimizedSchedule,
    onSelectOptimizedSchedule,
    onApplyOptimizedSchedule,
    onOptimize,
    optimizationPrompt,
    onPromptChange,
    useReviews,
    onUseReviewsChange,
    failedClasses,
    selectedSchedule
}) => {
    const insertExample = (text) => {
        const current = (optimizationPrompt || '').trim()
        onPromptChange(current ? `${current}, ${text}` : text)
    }

    const getFooter = () => {
        if (optimizing) {
            // Job vẫn chạy khi đóng modal; xong sẽ có thông báo dẫn tới Lịch sử xếp lịch
            return [
                <Button key="close" onClick={onCancel}>
                    Đóng, tiếp tục chạy nền
                </Button>
            ]
        }
        if (optimizedSchedules.length > 0) {
            return [
                <Button key="back" onClick={() => onSelectOptimizedSchedule(null)}>
                    Tối ưu lại
                </Button>,
                <Button
                    key="apply"
                    type="primary"
                    onClick={onApplyOptimizedSchedule}
                    disabled={!selectedOptimizedSchedule}
                >
                    Áp dụng lịch này
                </Button>
            ]
        }

        return [
            <Button key="cancel" onClick={onCancel}>
                Hủy
            </Button>,
            <Button
                key="optimize"
                type="primary"
                danger
                icon={<ScheduleOutlined />}
                onClick={onOptimize}
                loading={optimizing}
            >
                Bắt đầu xếp lịch
            </Button>
        ]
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
            width={1400}
            footer={getFooter()}
        >
            {optimizing ? (
                <JobProgress job={jobProgress} extra="Giữ các lớp đã đăng ký thành công, xếp lại các môn còn lại" />
            ) : optimizedSchedules.length > 0 ? (
                <div>
                    <Alert
                        message={`Tìm thấy ${optimizedSchedules.length} phương án tối ưu`}
                        description="Chọn một phương án để xem chi tiết và áp dụng vào lịch học của bạn"
                        type="success"
                        showIcon
                        style={{ marginBottom: 16 }}
                    />
                    <PromptAnalysis analysis={analysis} violations={selectedOptimizedSchedule?.violations} />

                    <div style={{ display: 'flex', gap: 16 }}>
                        <div style={{ width: 350, flexShrink: 0 }}>
                            <Card size="small" title="Các phương án">
                                <List
                                    dataSource={optimizedSchedules}
                                    renderItem={(schedule, index) => (
                                        <List.Item
                                            style={{
                                                cursor: 'pointer',
                                                background: selectedOptimizedSchedule?.id === schedule.id ? '#e6f7ff' : 'transparent',
                                                padding: '12px',
                                                borderRadius: '8px',
                                                marginBottom: '8px',
                                                border: selectedOptimizedSchedule?.id === schedule.id ? '2px solid #1890ff' : '1px solid #f0f0f0'
                                            }}
                                            onClick={() => onSelectOptimizedSchedule(schedule)}
                                        >
                                            <List.Item.Meta
                                                title={
                                                    <Space>
                                                        <span>Phương án {index + 1}</span>
                                                        <Tag color="blue">Điểm phạt: {schedule.score}</Tag>
                                                    </Space>
                                                }
                                                description={
                                                    <div style={{ fontSize: 12 }}>
                                                        <div>{schedule.scheduleData.length} lớp học</div>
                                                        <div>
                                                            {[...new Set(schedule.scheduleData.map(s => s.dayOfWeek))].length} ngày/tuần
                                                        </div>
                                                    </div>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            </Card>
                        </div>

                        <div style={{ flex: 1 }}>
                            {selectedOptimizedSchedule ? (
                                <Card size="small" title="Xem trước lịch">
                                    <Alert
                                        message="Lịch hoàn chỉnh"
                                        description="Các lớp đã đăng ký thành công được giữ nguyên, các môn còn lại được xếp lại"
                                        type="info"
                                        showIcon
                                        style={{ marginBottom: 16 }}
                                    />
                                    <MyScheduleCalendar
                                        schedules={selectedOptimizedSchedule.scheduleData}
                                        failedClasses={[]}
                                    />
                                </Card>
                            ) : (
                                <Card size="small">
                                    <Empty description="Chọn một phương án để xem chi tiết" />
                                </Card>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div>
                    <Alert
                        message="Nhập yêu cầu tối ưu hóa"
                        description="Mô tả các tiêu chí bạn muốn tối ưu (ví dụ: ít ngày học nhất, tránh học sáng sớm, tập trung vào buổi chiều...)"
                        type="info"
                        showIcon
                        style={{ marginBottom: 16 }}
                    />

                    <div style={{ marginBottom: 16 }}>
                        <strong>Các lớp cần xếp lại:</strong>
                        <div style={{ marginTop: 8 }}>
                            {selectedSchedule?.scheduleData
                                .filter(s => failedClasses.includes(s.uniqueKey))
                                .map(cls => (
                                    <Tag key={cls.uniqueKey} color="error" style={{ marginBottom: 4 }}>
                                        {cls.courseName} - Lớp {cls.classNumber}
                                    </Tag>
                                ))}
                        </div>
                    </div>

                    <Row gutter={[20, 16]}>
                        <Col xs={24} lg={14}>
                            <strong>Yêu cầu tối ưu hóa:</strong>
                            <Input.TextArea
                                value={optimizationPrompt}
                                onChange={(e) => onPromptChange(e.target.value)}
                                placeholder="Ví dụ: Tôi muốn đi học ít ngày nhất, ưu tiên học buổi chiều"
                                rows={6}
                                style={{ marginTop: 8 }}
                            />
                            <div style={{ marginTop: 12, color: 'var(--text-medium)', fontSize: 13 }}>
                                Bấm một câu ví dụ bên cạnh để thêm vào yêu cầu.
                            </div>
                            <ReviewFilterOption checked={useReviews} onChange={onUseReviewsChange} style={{ marginTop: 12 }} />
                        </Col>
                        <Col xs={24} lg={10}>
                            <ConstraintGuide onInsertExample={insertExample} maxHeight={340} />
                        </Col>
                    </Row>
                </div>
            )}
        </Modal>
    )
}

export default OptimizationModal

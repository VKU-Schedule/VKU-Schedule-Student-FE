import { Row, Col, Card, Slider, Button, Tag, Alert } from 'antd'
import { UndoOutlined } from '@ant-design/icons'
import { DEFAULT_GROUP_WEIGHTS, MAX_WEIGHT, MIN_WEIGHT, WEIGHT_GROUPS } from '../../constants/cpsatWeights'

// Bước "Cấu hình trọng số" (nhóm trọng số CP-SAT). Dùng ở AutoScheduleModal và EditJobModal.
const WeightsStep = ({ weights, onWeightChange, onResetWeights }) => {
    const changedCount = WEIGHT_GROUPS.filter(group => weights[group.key] !== DEFAULT_GROUP_WEIGHTS[group.key]).length

    return (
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
                                    <GroupIcon aria-hidden="true" style={{ fontSize: 20, color: 'var(--vku-navy)' }} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 600 }}>{group.label}</div>
                                        <div style={{ fontSize: 12, color: '#888' }}>{group.description}</div>
                                    </div>
                                    <div style={{
                                        width: 34,
                                        height: 34,
                                        flexShrink: 0,
                                        borderRadius: 8,
                                        background: changed ? 'linear-gradient(135deg, #d32f2f 0%, #f57c00 100%)' : '#f0f0f0',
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
}

export default WeightsStep

import { Row, Col, Space, Tag, Input } from 'antd'
import ConstraintGuide from './ConstraintGuide'
import ReviewFilterOption from './ReviewFilterOption'
import { PROMPT_TEMPLATES } from '../../constants/promptTemplates'
import { formatCourseName } from '../../utils/courseUtils'

const { TextArea } = Input

// Bước "Nhập sở thích": môn đã chọn (hoặc courseEditor để sửa danh sách môn), mẫu câu, câu yêu cầu,
// lọc theo đánh giá, danh mục ràng buộc. Dùng ở AutoScheduleModal và EditJobModal.
const PreferencesStep = ({
    selectedCourses = [],
    courseEditor,
    prompt,
    onPromptChange,
    onInsertTemplate,
    useReviews,
    onUseReviewsChange
}) => (
    <Row gutter={[20, 16]}>
        <Col xs={24} lg={14}>
            {courseEditor ?? (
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
            )}

            <div style={{ marginBottom: 16 }}>
                <strong>Mẫu gợi ý:</strong>
                <div style={{ marginTop: 8 }}>
                    <Space wrap>
                        {PROMPT_TEMPLATES.map((template, index) => (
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

            <div style={{ marginTop: 16, color: '#666', fontSize: 13 }}>
                Mô tả sở thích của bạn bằng tiếng Việt tự nhiên. Xem bên cạnh những yêu cầu hệ thống hiểu được; bấm một câu ví dụ để thêm vào.
            </div>

            <ReviewFilterOption checked={useReviews} onChange={onUseReviewsChange} style={{ marginTop: 12 }} />
        </Col>
        <Col xs={24} lg={10}>
            <ConstraintGuide onInsertExample={onInsertTemplate} maxHeight={360} />
        </Col>
    </Row>
)

export default PreferencesStep

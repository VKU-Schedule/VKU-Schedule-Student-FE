import { Card, Typography, Space, Tag } from 'antd'
import { FileTextOutlined, CommentOutlined } from '@ant-design/icons'

const { Title, Paragraph, Text } = Typography

/**
 * Card hiển thị tóm tắt các đánh giá của môn học
 *
 * Props:
 *   summary      - Nội dung tóm tắt (string)
 *   totalReviews - Tổng số review (number)
 *   subject      - Tên môn học (string)
 *   lecture      - Tên giảng viên (string)
 */
const SummaryCard = ({ summary, totalReviews, subject, lecture }) => {
    const isEmpty =
        !summary || summary === 'Chưa có đánh giá nào cho môn học này'

    return (
        <Card
            style={{
                marginBottom: 24,
                background: '#FFFFFF',
                border: '1px solid var(--divider)',
                borderLeft: '4px solid var(--vku-navy)',
                borderRadius: 8,
            }}
            bodyStyle={{ padding: '20px 24px' }}
        >
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
                {/* Header */}
                <Space align="center" size={8}>
                    <FileTextOutlined aria-hidden="true" style={{ fontSize: 18, color: 'var(--vku-navy)' }} />
                    <Title level={5} style={{ margin: 0, color: 'var(--vku-navy)' }}>
                        Tóm tắt đánh giá
                    </Title>
                    {totalReviews > 0 && (
                        <Tag
                            icon={<CommentOutlined />}
                            color="blue"
                            style={{ marginLeft: 4 }}
                        >
                            {totalReviews} đánh giá
                        </Tag>
                    )}
                </Space>

                {/* Tên môn học và giảng viên */}
                {subject && lecture && (
                    <Text type="secondary" style={{ fontSize: 13 }}>
                        {subject} — {lecture}
                    </Text>
                )}

                {/* Nội dung tóm tắt */}
                <Paragraph
                    style={{
                        margin: 0,
                        fontSize: 14,
                        color: isEmpty ? '#8c8c8c' : '#262626',
                        fontStyle: isEmpty ? 'italic' : 'normal',
                        lineHeight: 1.7,
                    }}
                >
                    {summary || 'Chưa có đánh giá nào cho môn học này'}
                </Paragraph>
            </Space>
        </Card>
    )
}

export default SummaryCard

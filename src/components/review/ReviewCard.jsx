import { Card, Tag, Badge, Typography, Space } from 'antd'
import { ClockCircleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
    ASPECT_LABELS,
    SENTIMENT_COLORS,
    SENTIMENT_LABELS,
    SENTIMENT_HEX_COLORS,
} from '../../utils/aspectLabels'

const { Text, Paragraph } = Typography

/**
 * Card hiển thị một review
 *
 * Props:
 *   review - { id, text, sentiment, aspect, Subject, Lecture, createdAt } (Subject hoặc Lecture có thể trống)
 */
const ReviewCard = ({ review }) => {
    const { text, sentiment, aspect, createdAt, Subject, Lecture } = review
    const target = [Subject, Lecture].filter(Boolean).join(' · ')

    const sentimentColor = SENTIMENT_COLORS[sentiment] || 'default'
    const sentimentLabel = SENTIMENT_LABELS[sentiment] || sentiment
    const sentimentHex = SENTIMENT_HEX_COLORS[sentiment] || '#8c8c8c'
    const aspectLabel = ASPECT_LABELS[aspect] || aspect

    const formattedDate = createdAt
        ? dayjs(createdAt).format('DD/MM/YYYY HH:mm')
        : ''

    return (
        <Card
            size="small"
            style={{
                marginBottom: 12,
                borderLeft: `4px solid ${sentimentHex}`,
                borderRadius: 8,
            }}
            bodyStyle={{ padding: '12px 16px' }}
        >
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
                {/* Môn học · giảng viên được đánh giá */}
                {target && (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {target}
                    </Text>
                )}

                {/* Nội dung review */}
                <Paragraph
                    style={{ margin: 0, fontSize: 14, color: 'var(--text-dark, #262626)' }}
                    ellipsis={{ rows: 4, expandable: true, symbol: 'Xem thêm' }}
                >
                    {text}
                </Paragraph>

                {/* Badges và timestamp */}
                <Space wrap size={8} style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Space wrap size={8}>
                        {/* Sentiment badge */}
                        <Badge
                            status={sentimentColor}
                            text={
                                <Text
                                    style={{
                                        color: sentimentHex,
                                        fontWeight: 600,
                                        fontSize: 12,
                                    }}
                                >
                                    {sentimentLabel}
                                </Text>
                            }
                        />

                        {/* Aspect tag */}
                        <Tag color="blue" style={{ fontSize: 12, margin: 0 }}>
                            {aspectLabel}
                        </Tag>
                    </Space>

                    {/* Timestamp */}
                    {formattedDate && (
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            <ClockCircleOutlined style={{ marginRight: 4 }} />
                            {formattedDate}
                        </Text>
                    )}
                </Space>
            </Space>
        </Card>
    )
}

export default ReviewCard

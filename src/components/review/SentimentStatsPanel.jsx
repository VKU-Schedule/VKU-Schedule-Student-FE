import { Card, Row, Col, Statistic, Progress, Typography, Space, Skeleton, Alert, Tag } from 'antd'
import {
    SmileOutlined,
    FrownOutlined,
    MehOutlined,
    CommentOutlined,
} from '@ant-design/icons'
import { ASPECT_LABELS } from '../../utils/aspectLabels'

const { Text, Title } = Typography

/**
 * SentimentStatsPanel — Hiển thị thống kê sentiment và aspect distribution.
 *
 * Props:
 *   stats   - { totalReviews, sentimentDistribution, aspectDistribution }
 *   loading - boolean
 *   error   - string | null
 */
const SentimentStatsPanel = ({ stats, loading, error }) => {
    if (loading) {
        return (
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
                <Skeleton active paragraph={{ rows: 2 }} />
                <Skeleton active paragraph={{ rows: 4 }} />
            </Space>
        )
    }

    if (error) {
        return <Alert type="error" message={error} showIcon />
    }

    if (!stats) return null

    const { totalReviews, sentimentDistribution, aspectDistribution } = stats

    const positive = sentimentDistribution?.positive ?? { count: 0, percentage: 0 }
    const negative = sentimentDistribution?.negative ?? { count: 0, percentage: 0 }
    const neutral = sentimentDistribution?.neutral ?? { count: 0, percentage: 0 }

    // Sắp xếp aspect theo số lượng giảm dần, lấy top 6
    const sortedAspects = Object.entries(aspectDistribution || {})
        .sort(([, a], [, b]) => b - a)
        .slice(0, 6)

    const maxAspectCount = sortedAspects[0]?.[1] || 1

    return (
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
            {/* Tổng số review */}
            <Card
                size="small"
                style={{ borderRadius: 10, background: 'linear-gradient(135deg, #fff1f0 0%, #ffe7e7 100%)', border: '1px solid #ffa39e' }}
                bodyStyle={{ padding: '16px 20px' }}
            >
                <Space align="center" size={12}>
                    <CommentOutlined style={{ fontSize: 28, color: 'var(--vku-red, #E31E24)' }} />
                    <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>Tổng số đánh giá</Text>
                        <Title level={3} style={{ margin: 0, color: 'var(--vku-red, #E31E24)' }}>
                            {totalReviews.toLocaleString()}
                        </Title>
                    </div>
                </Space>
            </Card>

            {/* Sentiment distribution */}
            <Card
                size="small"
                title={<Text strong>Phân bố cảm xúc</Text>}
                style={{ borderRadius: 10 }}
                bodyStyle={{ padding: '16px 20px' }}
            >
                <Space direction="vertical" style={{ width: '100%' }} size={12}>
                    {/* Positive */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <SmileOutlined style={{ color: '#52c41a' }} />
                                <Text style={{ color: '#52c41a', fontWeight: 600 }}>Tích cực</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {positive.count} ({positive.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={positive.percentage}
                            strokeColor="#52c41a"
                            trailColor="#f0f0f0"
                            showInfo={false}
                            size="small"
                        />
                    </div>

                    {/* Neutral */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <MehOutlined style={{ color: '#8c8c8c' }} />
                                <Text style={{ color: '#8c8c8c', fontWeight: 600 }}>Trung lập</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {neutral.count} ({neutral.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={neutral.percentage}
                            strokeColor="#8c8c8c"
                            trailColor="#f0f0f0"
                            showInfo={false}
                            size="small"
                        />
                    </div>

                    {/* Negative */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <FrownOutlined style={{ color: '#ff4d4f' }} />
                                <Text style={{ color: '#ff4d4f', fontWeight: 600 }}>Tiêu cực</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {negative.count} ({negative.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={negative.percentage}
                            strokeColor="#ff4d4f"
                            trailColor="#f0f0f0"
                            showInfo={false}
                            size="small"
                        />
                    </div>
                </Space>
            </Card>

            {/* Top aspects */}
            {sortedAspects.length > 0 && (
                <Card
                    size="small"
                    title={<Text strong>Khía cạnh nổi bật (Top 6)</Text>}
                    style={{ borderRadius: 10 }}
                    bodyStyle={{ padding: '16px 20px' }}
                >
                    <Space direction="vertical" style={{ width: '100%' }} size={10}>
                        {sortedAspects.map(([aspect, count]) => (
                            <div key={aspect}>
                                <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 3 }}>
                                    <Text style={{ fontSize: 13 }}>
                                        {ASPECT_LABELS[aspect] || aspect}
                                    </Text>
                                    <Text type="secondary" style={{ fontSize: 12 }}>{count}</Text>
                                </Space>
                                <Progress
                                    percent={Math.round((count / maxAspectCount) * 100)}
                                    strokeColor="var(--vku-red, #E31E24)"
                                    trailColor="#f0f0f0"
                                    showInfo={false}
                                    size="small"
                                />
                            </div>
                        ))}
                    </Space>
                </Card>
            )}
        </Space>
    )
}

export default SentimentStatsPanel

import { Progress, Typography, Space, Skeleton, Alert } from 'antd'
import Panel from '../ui/Panel'
import {
    SmileOutlined,
    FrownOutlined,
    MehOutlined,
} from '@ant-design/icons'
import { ASPECT_LABELS } from '../../utils/aspectLabels'

const { Text } = Typography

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
        <Panel
            title="Thống kê đánh giá"
            extra={<span className="ss-total"><strong>{totalReviews.toLocaleString()}</strong> đánh giá</span>}
        >
            {/* Sentiment distribution */}
            <div className="ss-section">
                <div className="ss-heading">Phân bố cảm xúc</div>
                <Space direction="vertical" style={{ width: '100%' }} size={12}>
                    {/* Positive */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <SmileOutlined style={{ color: '#2E7D32' }} />
                                <Text style={{ color: '#2E7D32', fontWeight: 600 }}>Tích cực</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {positive.count} ({positive.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={positive.percentage}
                            strokeColor="#2E7D32"
                            trailColor="#EEEEEE"
                            showInfo={false}
                            size="small"
                        />
                    </div>

                    {/* Neutral */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <MehOutlined style={{ color: '#8c8c8c' }} />
                                <Text style={{ color: '#666', fontWeight: 600 }}>Trung lập</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {neutral.count} ({neutral.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={neutral.percentage}
                            strokeColor="#8c8c8c"
                            trailColor="#EEEEEE"
                            showInfo={false}
                            size="small"
                        />
                    </div>

                    {/* Negative */}
                    <div>
                        <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
                            <Space size={6}>
                                <FrownOutlined style={{ color: '#C42031' }} />
                                <Text style={{ color: '#C42031', fontWeight: 600 }}>Tiêu cực</Text>
                            </Space>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {negative.count} ({negative.percentage}%)
                            </Text>
                        </Space>
                        <Progress
                            percent={negative.percentage}
                            strokeColor="#C42031"
                            trailColor="#EEEEEE"
                            showInfo={false}
                            size="small"
                        />
                    </div>
                </Space>
            </div>

            {/* Top aspects */}
            {sortedAspects.length > 0 && (
                <div className="ss-section">
                    <div className="ss-heading">Khía cạnh được nhắc nhiều nhất</div>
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
                                    strokeColor="var(--vku-navy)"
                                    trailColor="#EEEEEE"
                                    showInfo={false}
                                    size="small"
                                />
                            </div>
                        ))}
                    </Space>
                </div>
            )}
        </Panel>
    )
}

export default SentimentStatsPanel

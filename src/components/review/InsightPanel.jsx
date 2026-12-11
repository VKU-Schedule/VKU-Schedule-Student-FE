import { useState, useEffect } from 'react'
import { Button, Alert, Tag, Typography, Space, Spin } from 'antd'
import {
    FileTextOutlined,
    WarningOutlined,
    GlobalOutlined,
    BookOutlined,
    UserOutlined,
} from '@ant-design/icons'
import { getInsights } from '../../services/reviewService'
import Panel from '../ui/Panel'

const { Paragraph, Text } = Typography

/**
 * InsightPanel — khối nhận xét tổng hợp từ các đánh giá của sinh viên.
 *
 * Props:
 *   subject  - Tên môn học đang lọc (null = tổng quan)
 *   lecture  - Tên giảng viên đang lọc (null = tổng quan)
 */
const InsightPanel = ({ subject = null, lecture = null }) => {
    const [loading, setLoading] = useState(false)
    const [insights, setInsights] = useState(null)
    const [warnings, setWarnings] = useState([])
    const [error, setError] = useState(null)

    // Reset khi filter thay đổi
    useEffect(() => {
        setInsights(null)
        setWarnings([])
        setError(null)
    }, [subject, lecture])

    const isFiltered = subject || lecture

    const contextLabel = (() => {
        if (subject && lecture) return `${subject} — ${lecture}`
        if (subject) return subject
        if (lecture) return lecture
        return null
    })()

    const insightTitle = isFiltered ? 'Nhận xét chi tiết' : 'Nhận xét tổng quan'

    const placeholderText = isFiltered
        ? `Bấm "Tạo nhận xét" để xem nhận xét tổng hợp về ${contextLabel}.`
        : 'Bấm "Tạo nhận xét" để xem nhận xét tổng hợp từ toàn bộ đánh giá.'

    const handleGenerateInsight = async () => {
        setLoading(true)
        setError(null)
        setInsights(null)
        setWarnings([])

        try {
            const response = await getInsights(subject, lecture)
            setInsights(response.data.insights)
            setWarnings(response.data.warnings ?? [])
        } catch (err) {
            if (err.response?.status === 503) {
                setError('Dịch vụ phân tích hiện không khả dụng. Vui lòng thử lại sau.')
            } else {
                setError('Không thể tạo nhận xét. Vui lòng thử lại.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <Panel
            title={
                <>
                    Nhận xét tổng hợp{' '}
                    {isFiltered ? (
                        <Tag icon={subject ? <BookOutlined /> : <UserOutlined />}>{contextLabel}</Tag>
                    ) : (
                        <Tag icon={<GlobalOutlined />}>Tổng quan</Tag>
                    )}
                </>
            }
            extra={
                <Button
                    size="small"
                    icon={<FileTextOutlined />}
                    onClick={handleGenerateInsight}
                    loading={loading}
                >
                    Tạo nhận xét
                </Button>
            }
        >
            {loading && (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                    <Spin tip="Đang tổng hợp đánh giá..." />
                </div>
            )}

            {!loading && error && (
                <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />
            )}

            {!loading && insights && (
                <Space direction="vertical" style={{ width: '100%' }} size={12}>
                    <div
                        style={{
                            background: 'var(--white)',
                            border: '1px solid var(--border)',
                            borderLeft: '4px solid var(--vku-navy)',
                            borderRadius: 4,
                            padding: '12px 16px',
                        }}
                    >
                        <Text
                            strong
                            style={{
                                display: 'block',
                                marginBottom: 6,
                                color: 'var(--vku-navy)',
                            }}
                        >
                            {insightTitle}
                        </Text>
                        <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                            {insights}
                        </Paragraph>
                    </div>

                    {warnings.length > 0 && (
                        <Space direction="vertical" style={{ width: '100%' }} size={8}>
                            <Text strong style={{ color: '#B35F00' }}>
                                <WarningOutlined style={{ marginRight: 6 }} />
                                Cảnh báo ({warnings.length})
                            </Text>
                            {warnings.map((warning, index) => (
                                <Alert key={index} type="warning" message={warning} showIcon />
                            ))}
                        </Space>
                    )}
                </Space>
            )}

            {!loading && !insights && !error && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
                    {placeholderText}
                </div>
            )}
        </Panel>
    )
}

export default InsightPanel

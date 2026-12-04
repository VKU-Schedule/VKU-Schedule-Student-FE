import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Empty, Space, Table, Tag, Typography, message } from 'antd'
import { HistoryOutlined, ReloadOutlined } from '@ant-design/icons'
import { schedulingAPI } from '../services/api'
import { getErrorMessage } from '../services/httpClient'
import { JobStatusTag, JobTypeTag } from '../components/Schedule/JobTags'
import { courseLabel, formatDateTime, formatElapsed, isFinalStatus, progressText } from '../utils/schedulingJobs'

const PAGE_SIZE = 20
const REFRESH_MS = 2000

// Các lần xếp lịch tự động / xếp lại của sinh viên (GET /api/scheduling/jobs), mới nhất trước
const SchedulingHistory = () => {
    const navigate = useNavigate()
    const [page, setPage] = useState(0)
    const [data, setData] = useState({ items: [], total: 0 })
    const [loading, setLoading] = useState(false)

    const load = useCallback(async (quiet = false) => {
        if (!quiet) setLoading(true)
        try {
            const response = await schedulingAPI.listJobs({ page, size: PAGE_SIZE })
            setData({ items: response.data?.items || [], total: response.data?.total || 0 })
        } catch (error) {
            if (!quiet) message.error('Không thể tải lịch sử xếp lịch: ' + getErrorMessage(error))
        } finally {
            if (!quiet) setLoading(false)
        }
    }, [page])

    useEffect(() => {
        load()
    }, [load])

    // Còn job đang chờ / đang chạy: tự làm mới để thấy tiến độ
    const hasActive = data.items.some((job) => !isFinalStatus(job.status))
    useEffect(() => {
        if (!hasActive) return undefined
        const timer = setInterval(() => load(true), REFRESH_MS)
        return () => clearInterval(timer)
    }, [hasActive, load])

    const columns = [
        {
            title: 'Thời gian',
            dataIndex: 'created_at',
            width: 150,
            render: (value) => formatDateTime(value)
        },
        {
            title: 'Loại',
            dataIndex: 'type',
            width: 100,
            render: (type) => <JobTypeTag type={type} />
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            width: 190,
            render: (_, job) => (
                <Space direction="vertical" size={2}>
                    <JobStatusTag job={job} />
                    {!isFinalStatus(job.status) && (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{progressText(job)}</Typography.Text>
                    )}
                </Space>
            )
        },
        {
            title: 'Môn học',
            dataIndex: 'courses',
            render: (courses) => (
                <Space size={[4, 4]} wrap>
                    {(courses || []).map((course, i) => <Tag key={i} color="blue">{courseLabel(course)}</Tag>)}
                </Space>
            )
        },
        {
            title: 'Yêu cầu',
            dataIndex: 'prompt',
            width: 260,
            render: (prompt) => (
                <Typography.Paragraph ellipsis={{ rows: 2, tooltip: prompt }} style={{ margin: 0 }}>
                    {prompt || <Typography.Text type="secondary">(không có)</Typography.Text>}
                </Typography.Paragraph>
            )
        },
        {
            title: 'Số lịch',
            dataIndex: 'schedule_count',
            width: 80,
            align: 'center',
            render: (count, job) => (job.status === 'succeeded' ? count ?? 0 : '—')
        },
        {
            title: 'Thời gian chạy',
            dataIndex: 'elapsed_ms',
            width: 120,
            render: (ms) => formatElapsed(ms)
        }
    ]

    return (
        <div>
            <h1 style={{ color: 'var(--vku-navy)', fontWeight: 700 }}>Lịch Sử Xếp Lịch</h1>

            <Card style={{ marginTop: 24 }} className="vku-card">
                <div className="vku-card-header">
                    <HistoryOutlined style={{ fontSize: 24, color: 'var(--vku-red)' }} />
                    <h2 className="vku-card-title">Các lần xếp lịch tự động</h2>
                    <span className="vku-badge">{data.total}</span>
                    <Button
                        icon={<ReloadOutlined />}
                        size="small"
                        onClick={() => load()}
                        style={{ marginLeft: 'auto' }}
                    >
                        Làm mới
                    </Button>
                </div>

                <Table
                    rowKey="id"
                    columns={columns}
                    dataSource={data.items}
                    loading={loading}
                    scroll={{ x: 1000 }}
                    locale={{ emptyText: <Empty description="Chưa có lần xếp lịch nào" /> }}
                    onRow={(job) => ({
                        onClick: () => navigate(`/scheduling-history/${job.id}`),
                        style: { cursor: 'pointer' }
                    })}
                    pagination={{
                        current: page + 1,
                        pageSize: PAGE_SIZE,
                        total: data.total,
                        showSizeChanger: false,
                        hideOnSinglePage: true,
                        onChange: (next) => setPage(next - 1)
                    }}
                />
            </Card>
        </div>
    )
}

export default SchedulingHistory

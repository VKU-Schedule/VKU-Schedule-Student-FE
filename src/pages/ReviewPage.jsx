import { useState, useEffect, useCallback } from 'react'
import {
    Card,
    Row,
    Col,
    Select,
    Typography,
    Skeleton,
    Alert,
    Pagination,
    Empty,
    Divider,
    Space,
    Button,
} from 'antd'
import {
    CommentOutlined,
    BookOutlined,
    ReloadOutlined,
} from '@ant-design/icons'
import SummaryCard from '../components/review/SummaryCard'
import ReviewCard from '../components/review/ReviewCard'
import ReviewForm from '../components/review/ReviewForm'
import InsightPanel from '../components/review/InsightPanel'
import SentimentStatsPanel from '../components/review/SentimentStatsPanel'
import {
    getReviews,
    getSummary,
    getAllSubjects,
    getLecturesBySubject,
    getAllLectures,
    getStats,
} from '../services/reviewService'

const { Title, Text } = Typography
const { Option } = Select

const PAGE_SIZE = 20

const ReviewPage = () => {
    // ─── Filter state ─────────────────────────────────────────────────────────────
    const [subject, setSubject] = useState(null)
    const [lecture, setLecture] = useState(null)

    // ─── Filter options from API ──────────────────────────────────────────────────
    const [subjectOptions, setSubjectOptions] = useState([])
    const [lectureOptions, setLectureOptions] = useState([])
    const [loadingSubjects, setLoadingSubjects] = useState(false)
    const [loadingLectures, setLoadingLectures] = useState(false)

    // ─── Reviews ──────────────────────────────────────────────────────────────────
    const [reviews, setReviews] = useState([])
    const [pagination, setPagination] = useState({ page: 1, size: PAGE_SIZE, total: 0, totalPages: 0 })
    const [loadingReviews, setLoadingReviews] = useState(false)
    const [reviewsError, setReviewsError] = useState(null)

    // ─── Summary ──────────────────────────────────────────────────────────────────
    const [summary, setSummary] = useState(null)
    const [totalReviews, setTotalReviews] = useState(0)
    const [loadingSummary, setLoadingSummary] = useState(false)

    // ─── Stats ────────────────────────────────────────────────────────────────────
    const [stats, setStats] = useState(null)
    const [loadingStats, setLoadingStats] = useState(false)
    const [statsError, setStatsError] = useState(null)

    // Tăng sau khi đăng đánh giá để tải lại danh sách môn / giảng viên ở thanh lọc
    const [optionsVersion, setOptionsVersion] = useState(0)

    // ─── Load subjects ────────────────────────────────────────────────────────────
    useEffect(() => {
        setLoadingSubjects(true)
        getAllSubjects()
            .then((res) => setSubjectOptions(res.data || []))
            .catch(() => setSubjectOptions([]))
            .finally(() => setLoadingSubjects(false))
    }, [optionsVersion])

    // ─── Load lectures (cascading: theo môn nếu đã chọn, ngược lại tất cả) ────────
    useEffect(() => {
        setLoadingLectures(true)
        const req = subject ? getLecturesBySubject(subject) : getAllLectures()
        req
            .then((res) => setLectureOptions(res.data || []))
            .catch(() => setLectureOptions([]))
            .finally(() => setLoadingLectures(false))
    }, [subject, optionsVersion])

    // ─── Handle subject change ────────────────────────────────────────────────────
    const handleSubjectChange = (value) => {
        setSubject(value ?? null)
        setLecture(null)
        // Reset content
        setReviews([])
        setSummary(null)
        setStats(null)
        setPagination({ page: 1, size: PAGE_SIZE, total: 0, totalPages: 0 })
    }

    const handleLectureChange = (value) => {
        setLecture(value ?? null)
        setReviews([])
        setSummary(null)
        setStats(null)
        setPagination({ page: 1, size: PAGE_SIZE, total: 0, totalPages: 0 })
    }

    // ─── Load reviews ─────────────────────────────────────────────────────────────
    const loadReviews = useCallback(async (sub, lec, page = 1) => {
        if (!sub && !lec) return
        setLoadingReviews(true)
        setReviewsError(null)
        try {
            const res = await getReviews(sub, lec, page, PAGE_SIZE)
            const { reviews: list = [], pagination: pag = {} } = res.data
            setReviews(list)
            setPagination({
                page: pag.page || page,
                size: pag.size || PAGE_SIZE,
                total: pag.total || 0,
                totalPages: pag.totalPages || 0,
            })
        } catch {
            setReviewsError('Không thể tải danh sách đánh giá. Vui lòng thử lại.')
        } finally {
            setLoadingReviews(false)
        }
    }, [])

    // ─── Load summary ─────────────────────────────────────────────────────────────
    const loadSummary = useCallback(async (sub, lec) => {
        if (!sub || !lec) return
        setLoadingSummary(true)
        try {
            const res = await getSummary(sub, lec)
            setSummary(res.data?.summary || null)
            setTotalReviews(res.data?.totalReviews || 0)
        } catch {
            setSummary(null)
        } finally {
            setLoadingSummary(false)
        }
    }, [])

    // ─── Load stats ───────────────────────────────────────────────────────────────
    const loadStats = useCallback(async (sub, lec) => {
        setLoadingStats(true)
        setStatsError(null)
        try {
            const res = await getStats(sub, lec)
            setStats(res.data)
        } catch (err) {
            setStatsError(
                err.response?.status === 503
                    ? 'Dịch vụ thống kê hiện không khả dụng. Vui lòng thử lại sau.'
                    : 'Không thể tải dữ liệu thống kê. Vui lòng thử lại.'
            )
        } finally {
            setLoadingStats(false)
        }
    }, [])

    // ─── Fetch all data when both filters are set (or stats when only subject) ────
    useEffect(() => {
        // Stats luôn load khi filter thay đổi (kể cả khi chưa chọn gì = tổng quan)
        loadStats(subject, lecture)

        // Danh sách: khi đã chọn ít nhất môn hoặc giảng viên; tóm tắt AI: chỉ khi chọn cả hai
        if (subject || lecture) loadReviews(subject, lecture, 1)
        if (subject && lecture) loadSummary(subject, lecture)
    }, [subject, lecture, loadStats, loadReviews, loadSummary])

    const handlePageChange = (page) => {
        loadReviews(subject, lecture, page)
    }

    const handleReviewSuccess = () => {
        setOptionsVersion((v) => v + 1)
        loadStats(subject, lecture)
        if (subject || lecture) loadReviews(subject, lecture, 1)
        if (subject && lecture) loadSummary(subject, lecture)
    }

    const handleRefresh = () => {
        loadStats(subject, lecture)
        if (subject || lecture) loadReviews(subject, lecture, pagination.page)
        if (subject && lecture) loadSummary(subject, lecture)
    }

    const anySelected = !!subject || !!lecture
    const courseSelected = !!subject && !!lecture

    return (
        <div>
            {/* Page header */}
            <div
                style={{
                    padding: '24px',
                    background: 'linear-gradient(135deg, var(--vku-red, #c0392b) 0%, var(--vku-navy, #1a2a4a) 100%)',
                    borderRadius: 12,
                    color: 'white',
                    marginBottom: 24,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
            >
                <Space align="center" size={12}>
                    <CommentOutlined style={{ fontSize: 28 }} />
                    <div>
                        <Title level={3} style={{ color: 'white', margin: 0 }}>
                            Đánh giá môn học
                        </Title>
                        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>
                            Chia sẻ trải nghiệm học tập và xem thống kê cảm xúc từ cộng đồng sinh viên
                        </Text>
                    </div>
                </Space>
            </div>

            {/* Filter bar */}
            <Card
                style={{ marginBottom: 24, borderRadius: 12 }}
                bodyStyle={{ padding: '16px 20px' }}
            >
                <Space size={16} wrap style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space size={16} wrap>
                        <Space align="center" size={8}>
                            <BookOutlined style={{ fontSize: 16, color: 'var(--vku-red, #E31E24)' }} />
                            <Text strong>Lọc theo:</Text>
                        </Space>

                        <div>
                            <Text strong style={{ display: 'block', marginBottom: 4 }}>
                                Môn học
                            </Text>
                            <Select
                                placeholder="Tất cả môn học"
                                style={{ width: 240 }}
                                allowClear
                                showSearch
                                optionFilterProp="children"
                                value={subject}
                                onChange={handleSubjectChange}
                                loading={loadingSubjects}
                            >
                                {subjectOptions.map((s) => (
                                    <Option key={s.subject} value={s.subject}>
                                        {s.subject}
                                        <Text type="secondary" style={{ fontSize: 12, marginLeft: 6 }}>
                                            ({s.totalReviews})
                                        </Text>
                                    </Option>
                                ))}
                            </Select>
                        </div>

                        <div>
                            <Text strong style={{ display: 'block', marginBottom: 4 }}>
                                Giảng viên
                            </Text>
                            <Select
                                placeholder={subject ? `Giảng viên dạy ${subject}` : 'Tất cả giảng viên'}
                                style={{ width: 240 }}
                                allowClear
                                showSearch
                                optionFilterProp="children"
                                value={lecture}
                                onChange={handleLectureChange}
                                loading={loadingLectures}
                            >
                                {lectureOptions.map((l) => (
                                    <Option key={l.lecture} value={l.lecture}>
                                        {l.lecture}
                                        <Text type="secondary" style={{ fontSize: 12, marginLeft: 6 }}>
                                            ({l.totalReviews})
                                        </Text>
                                    </Option>
                                ))}
                            </Select>
                        </div>
                    </Space>

                    <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={loadingStats || loadingReviews}>
                        Làm mới
                    </Button>
                </Space>
            </Card>

            {/* Stats + Insight — luôn hiển thị (tổng quan hoặc theo filter) */}
            <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
                <Col xs={24} lg={10}>
                    <SentimentStatsPanel
                        stats={stats}
                        loading={loadingStats}
                        error={statsError}
                    />
                </Col>
                <Col xs={24} lg={14}>
                    <InsightPanel subject={subject} lecture={lecture} />
                </Col>
            </Row>

            {/* Tóm tắt AI — khi đã chọn cả môn lẫn giảng viên */}
            {courseSelected && (
                loadingSummary ? (
                    <Skeleton active paragraph={{ rows: 3 }} style={{ marginBottom: 24 }} />
                ) : (
                    <SummaryCard
                        summary={summary}
                        totalReviews={totalReviews}
                        subject={subject}
                        lecture={lecture}
                    />
                )
            )}

            <Row gutter={[24, 24]}>
                {/* Danh sách đánh giá — khi đã chọn ít nhất môn hoặc giảng viên */}
                <Col xs={24} lg={14}>
                    {anySelected ? (
                        <Card
                            style={{ borderRadius: 12 }}
                            bodyStyle={{ padding: '20px 24px' }}
                            title={
                                <Space>
                                    <CommentOutlined />
                                    <span>Danh sách đánh giá</span>
                                    {pagination.total > 0 && (
                                        <Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>
                                            ({pagination.total} đánh giá)
                                        </Text>
                                    )}
                                </Space>
                            }
                        >
                            {reviewsError && (
                                <Alert
                                    message={reviewsError}
                                    type="error"
                                    showIcon
                                    style={{ marginBottom: 16 }}
                                />
                            )}

                            {loadingReviews ? (
                                <>
                                    <Skeleton active paragraph={{ rows: 4 }} style={{ marginBottom: 12 }} />
                                    <Skeleton active paragraph={{ rows: 4 }} style={{ marginBottom: 12 }} />
                                    <Skeleton active paragraph={{ rows: 4 }} />
                                </>
                            ) : reviews.length === 0 ? (
                                <Empty
                                    description="Chưa có đánh giá nào khớp bộ lọc"
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                />
                            ) : (
                                <>
                                    {reviews.map((review) => (
                                        <ReviewCard key={review.id} review={review} />
                                    ))}

                                    {pagination.total > PAGE_SIZE && (
                                        <>
                                            <Divider style={{ margin: '16px 0' }} />
                                            <div style={{ textAlign: 'center' }}>
                                                <Pagination
                                                    current={pagination.page}
                                                    pageSize={pagination.size}
                                                    total={pagination.total}
                                                    onChange={handlePageChange}
                                                    showSizeChanger={false}
                                                    showTotal={(total) => `Tổng ${total} đánh giá`}
                                                />
                                            </div>
                                        </>
                                    )}
                                </>
                            )}
                        </Card>
                    ) : (
                        <Card
                            style={{ borderRadius: 12, textAlign: 'center' }}
                            bodyStyle={{ padding: '40px 24px' }}
                        >
                            <Empty
                                image={<CommentOutlined style={{ fontSize: 56, color: '#d9d9d9' }} />}
                                imageStyle={{ height: 72 }}
                                description={
                                    <Text type="secondary">
                                        Chọn <Text strong>môn học</Text> hoặc <Text strong>giảng viên</Text> ở trên để xem danh sách đánh giá
                                    </Text>
                                }
                            />
                        </Card>
                    )}
                </Col>

                {/* Form viết đánh giá — luôn hiển thị, tự chọn môn / giảng viên */}
                <Col xs={24} lg={10}>
                    <ReviewForm
                        subject={subject}
                        lecture={lecture}
                        onSuccess={handleReviewSuccess}
                    />
                </Col>
            </Row>
        </div>
    )
}

export default ReviewPage

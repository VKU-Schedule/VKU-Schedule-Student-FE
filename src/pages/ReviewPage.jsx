import { useState, useEffect, useCallback } from 'react'
import {
    Row,
    Col,
    Select,
    Typography,
    Skeleton,
    Alert,
    Pagination,
    Empty,
    Divider,
    Button,
} from 'antd'
import {
    CommentOutlined,
    ReloadOutlined,
} from '@ant-design/icons'
import Panel from '../components/ui/Panel'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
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

    // ─── Load subjects on mount ───────────────────────────────────────────────────
    useEffect(() => {
        setLoadingSubjects(true)
        getAllSubjects()
            .then((res) => setSubjectOptions(res.data || []))
            .catch(() => setSubjectOptions([]))
            .finally(() => setLoadingSubjects(false))
    }, [])

    // ─── Load lectures (cascading: theo môn nếu đã chọn, ngược lại tất cả) ────────
    useEffect(() => {
        setLoadingLectures(true)
        const req = subject ? getLecturesBySubject(subject) : getAllLectures()
        req
            .then((res) => setLectureOptions(res.data || []))
            .catch(() => setLectureOptions([]))
            .finally(() => setLoadingLectures(false))
    }, [subject])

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
        if (!sub || !lec) return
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

        // Reviews + Summary chỉ load khi đã chọn cả môn lẫn giảng viên
        if (subject && lecture) {
            loadReviews(subject, lecture, 1)
            loadSummary(subject, lecture)
        }
    }, [subject, lecture, loadStats, loadReviews, loadSummary])

    const handlePageChange = (page) => {
        loadReviews(subject, lecture, page)
    }

    const handleReviewSuccess = () => {
        loadReviews(subject, lecture, 1)
        loadSummary(subject, lecture)
        loadStats(subject, lecture)
    }

    const handleRefresh = () => {
        loadStats(subject, lecture)
        if (subject && lecture) {
            loadReviews(subject, lecture, pagination.page)
            loadSummary(subject, lecture)
        }
    }

    const courseSelected = !!subject && !!lecture

    return (
        <div>
            <PageHeader
                title="Đánh giá môn học"
                description="Xem đánh giá của sinh viên theo môn và giảng viên, và viết đánh giá của bạn."
            />

            {/* Filter bar */}
            <Panel title="Lọc đánh giá" extra={
                <Button size="small" icon={<ReloadOutlined />} onClick={handleRefresh} loading={loadingStats || loadingReviews}>
                    Làm mới
                </Button>
            }>
                <div className="rv-filters">
                    <div className="cs-field">
                        <label htmlFor="rv-subject" className="cs-field__label">Môn học</label>
                        <Select
                            id="rv-subject"
                            placeholder="Tất cả môn học"
                            style={{ width: '100%' }}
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

                    <div className="cs-field">
                        <label htmlFor="rv-lecture" className="cs-field__label">Giảng viên</label>
                        <Select
                            id="rv-lecture"
                            placeholder={subject ? `Giảng viên dạy ${subject}` : 'Tất cả giảng viên'}
                            style={{ width: '100%' }}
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
                </div>
            </Panel>

            {/* Stats + Insight — luôn hiển thị (tổng quan hoặc theo filter) */}
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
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

            {/* Reviews + Form — chỉ hiển thị khi đã chọn cả môn lẫn giảng viên */}
            {courseSelected ? (
                <>
                    {/* Tóm tắt đánh giá */}
                    {loadingSummary ? (
                        <Skeleton active paragraph={{ rows: 3 }} style={{ marginBottom: 16 }} />
                    ) : (
                        <SummaryCard
                            summary={summary}
                            totalReviews={totalReviews}
                            subject={subject}
                            lecture={lecture}
                        />
                    )}

                    <Row gutter={[16, 16]}>
                        {/* Review list */}
                        <Col xs={24} lg={14}>
                            <Panel
                                title={
                                    <>
                                        Danh sách đánh giá
                                        {pagination.total > 0 && (
                                            <Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>
                                                {' '}({pagination.total} đánh giá)
                                            </Text>
                                        )}
                                    </>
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
                                        description="Chưa có đánh giá nào cho môn học này"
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
                            </Panel>
                        </Col>

                        {/* Review form */}
                        <Col xs={24} lg={10}>
                            <ReviewForm
                                subject={subject}
                                lecture={lecture}
                                onSuccess={handleReviewSuccess}
                            />
                        </Col>
                    </Row>
                </>
            ) : (
                <Panel>
                    <EmptyState
                        icon={<CommentOutlined />}
                        title="Chọn môn học và giảng viên"
                        description="Chọn ở khung “Lọc đánh giá” để xem danh sách đánh giá và viết đánh giá."
                    />
                </Panel>
            )}
        </div>
    )
}

export default ReviewPage

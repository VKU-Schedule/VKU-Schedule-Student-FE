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
} from 'antd'
import { CommentOutlined, BookOutlined } from '@ant-design/icons'
import CourseSelector from '../components/review/CourseSelector'
import SummaryCard from '../components/review/SummaryCard'
import ReviewCard from '../components/review/ReviewCard'
import ReviewForm from '../components/review/ReviewForm'
import { getReviews, getSummary } from '../services/reviewService'
import { studentAPI } from '../services/api'

const { Title, Text } = Typography

const PAGE_SIZE = 20

const ReviewPage = () => {
    // Semester selection (needed by CourseSelector)
    const [academicYears, setAcademicYears] = useState([])
    const [semesters, setSemesters] = useState([])
    const [selectedAcademicYear, setSelectedAcademicYear] = useState(null)
    const [selectedSemester, setSelectedSemester] = useState(null)
    const [loadingAcademicYears, setLoadingAcademicYears] = useState(false)
    const [loadingSemesters, setLoadingSemesters] = useState(false)
    const [semesterError, setSemesterError] = useState(null)

    // Selected course
    const [selectedSubject, setSelectedSubject] = useState(null)
    const [selectedLecture, setSelectedLecture] = useState(null)

    // Reviews
    const [reviews, setReviews] = useState([])
    const [pagination, setPagination] = useState({ page: 1, size: PAGE_SIZE, total: 0, totalPages: 0 })
    const [loadingReviews, setLoadingReviews] = useState(false)
    const [reviewsError, setReviewsError] = useState(null)

    // Summary
    const [summary, setSummary] = useState(null)
    const [totalReviews, setTotalReviews] = useState(0)
    const [loadingSummary, setLoadingSummary] = useState(false)

    // ─── Load academic years on mount ───────────────────────────────────────────
    useEffect(() => {
        setLoadingAcademicYears(true)
        setSemesterError(null)
        studentAPI
            .getAcademicYears()
            .then((res) => {
                const data = res.data?.data || res.data || []
                setAcademicYears(Array.isArray(data) ? data : [])
            })
            .catch(() => setSemesterError('Không thể tải danh sách năm học. Vui lòng thử lại.'))
            .finally(() => setLoadingAcademicYears(false))
    }, [])

    // ─── Load semesters when academic year changes ───────────────────────────────
    const handleAcademicYearChange = (yearId) => {
        setSelectedAcademicYear(yearId)
        setSelectedSemester(null)
        setSemesters([])
        setSelectedSubject(null)
        setSelectedLecture(null)
        setReviews([])
        setSummary(null)

        setLoadingSemesters(true)
        studentAPI
            .getSemesters(yearId)
            .then((res) => {
                const data = res.data?.data || res.data || []
                setSemesters(Array.isArray(data) ? data : [])
            })
            .catch(() => setSemesterError('Không thể tải danh sách học kỳ. Vui lòng thử lại.'))
            .finally(() => setLoadingSemesters(false))
    }

    // ─── Load reviews ────────────────────────────────────────────────────────────
    const loadReviews = useCallback(
        async (subject, lecture, page = 1) => {
            if (!subject || !lecture) return

            setLoadingReviews(true)
            setReviewsError(null)

            try {
                const res = await getReviews(subject, lecture, page, PAGE_SIZE)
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
        },
        []
    )

    // ─── Load summary ────────────────────────────────────────────────────────────
    const loadSummary = useCallback(async (subject, lecture) => {
        if (!subject || !lecture) return

        setLoadingSummary(true)
        try {
            const res = await getSummary(subject, lecture)
            setSummary(res.data?.summary || null)
            setTotalReviews(res.data?.totalReviews || 0)
        } catch {
            // Summary failure is non-critical; silently ignore
            setSummary(null)
        } finally {
            setLoadingSummary(false)
        }
    }, [])

    // ─── When course is selected ─────────────────────────────────────────────────
    const handleCourseSelect = (subject, lecture) => {
        setSelectedSubject(subject)
        setSelectedLecture(lecture)
        setReviews([])
        setSummary(null)
        setPagination({ page: 1, size: PAGE_SIZE, total: 0, totalPages: 0 })

        loadReviews(subject, lecture, 1)
        loadSummary(subject, lecture)
    }

    // ─── Pagination change ───────────────────────────────────────────────────────
    const handlePageChange = (page) => {
        loadReviews(selectedSubject, selectedLecture, page)
    }

    // ─── After successful review submission ──────────────────────────────────────
    const handleReviewSuccess = () => {
        loadReviews(selectedSubject, selectedLecture, 1)
        loadSummary(selectedSubject, selectedLecture)
    }

    const academicYearOptions = academicYears.map((y) => ({
        value: y.id || y.academicYearId,
        label: y.name || y.academicYear || y.id,
    }))

    const semesterOptions = semesters.map((s) => ({
        value: s.id || s.semesterId,
        label: s.name || s.semesterName || s.id,
    }))

    const courseSelected = !!selectedSubject && !!selectedLecture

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
                            Chia sẻ trải nghiệm học tập và xem đánh giá của các sinh viên khác
                        </Text>
                    </div>
                </Space>
            </div>

            {/* Semester & Course selection */}
            <Card
                style={{ marginBottom: 24, borderRadius: 12 }}
                bodyStyle={{ padding: '20px 24px' }}
            >
                <Space align="center" size={8} style={{ marginBottom: 16 }}>
                    <BookOutlined style={{ fontSize: 18, color: 'var(--vku-red, #c0392b)' }} />
                    <Title level={5} style={{ margin: 0 }}>
                        Chọn môn học
                    </Title>
                </Space>

                {semesterError && (
                    <Alert
                        message={semesterError}
                        type="error"
                        showIcon
                        closable
                        onClose={() => setSemesterError(null)}
                        style={{ marginBottom: 16 }}
                    />
                )}

                {/* Academic year + Semester row */}
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={12}>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>
                            Năm học
                        </Text>
                        <Select
                            placeholder="Chọn năm học"
                            style={{ width: '100%' }}
                            options={academicYearOptions}
                            value={selectedAcademicYear}
                            onChange={handleAcademicYearChange}
                            loading={loadingAcademicYears}
                            allowClear
                        />
                    </Col>
                    <Col xs={24} sm={12}>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>
                            Học kỳ
                        </Text>
                        <Select
                            placeholder="Chọn học kỳ"
                            style={{ width: '100%' }}
                            options={semesterOptions}
                            value={selectedSemester}
                            onChange={(val) => {
                                setSelectedSemester(val)
                                setSelectedSubject(null)
                                setSelectedLecture(null)
                                setReviews([])
                                setSummary(null)
                            }}
                            loading={loadingSemesters}
                            disabled={!selectedAcademicYear || loadingSemesters}
                            allowClear
                        />
                    </Col>
                </Row>

                {/* Cohort → Class → Course dropdowns */}
                <CourseSelector
                    semesterId={selectedSemester}
                    onSelect={handleCourseSelect}
                />
            </Card>

            {/* Content area — only shown after course is selected */}
            {courseSelected && (
                <>
                    {/* AI Summary */}
                    {loadingSummary ? (
                        <Skeleton active paragraph={{ rows: 3 }} style={{ marginBottom: 24 }} />
                    ) : (
                        <SummaryCard
                            summary={summary}
                            totalReviews={totalReviews}
                            subject={selectedSubject}
                            lecture={selectedLecture}
                        />
                    )}

                    <Row gutter={[24, 24]}>
                        {/* Review list */}
                        <Col xs={24} lg={14}>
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
                            </Card>
                        </Col>

                        {/* Review form */}
                        <Col xs={24} lg={10}>
                            <ReviewForm
                                subject={selectedSubject}
                                lecture={selectedLecture}
                                onSuccess={handleReviewSuccess}
                            />
                        </Col>
                    </Row>
                </>
            )}

            {/* Placeholder when no course selected */}
            {!courseSelected && (
                <Card
                    style={{ borderRadius: 12, textAlign: 'center' }}
                    bodyStyle={{ padding: '48px 24px' }}
                >
                    <Empty
                        image={<CommentOutlined style={{ fontSize: 64, color: '#d9d9d9' }} />}
                        imageStyle={{ height: 80 }}
                        description={
                            <Text type="secondary">
                                Chọn môn học ở trên để xem và viết đánh giá
                            </Text>
                        }
                    />
                </Card>
            )}
        </div>
    )
}

export default ReviewPage

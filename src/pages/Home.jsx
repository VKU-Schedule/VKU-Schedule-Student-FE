import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Row, Col, Skeleton } from 'antd'
import { useAuth } from '../contexts/AuthContext'
import { schedulingAPI, studentAPI } from '../services/api'
import Panel from '../components/ui/Panel'
import { JobStatusTag, JobTypeTag } from '../components/Schedule/JobTags'
import { ScheduleKindTag } from '../components/MySchedules/SavedScheduleList'
import { formatDateTime } from '../utils/schedulingJobs'
import { parseSavedClasses, summarizeSchedule } from '../utils/scheduleStats'
import './Home.css'

const SHORTCUTS = [
    { to: '/select-courses', label: 'Chọn môn học', desc: 'Tìm môn theo tên, mã hoặc giảng viên' },
    { to: '/manual-schedule', label: 'Xếp lịch thủ công', desc: 'Tự chọn lớp, thấy xung đột ngay' },
    { to: '/my-schedules', label: 'Lịch của tôi', desc: 'Các phương án đã lưu' },
    { to: '/scheduling-history', label: 'Lịch sử xếp lịch', desc: 'Kết quả các lần xếp tự động' },
    { to: '/reviews', label: 'Đánh giá môn học', desc: 'Xem và viết đánh giá' }
]

const STEPS = [
    { title: 'Chọn môn học', desc: 'Tìm và thêm các môn muốn đăng ký trong học kỳ.' },
    { title: 'Xếp lịch', desc: 'Tự chọn từng lớp, hoặc mô tả mong muốn (ví dụ “không học thứ Bảy”) để hệ thống xếp tự động.' },
    { title: 'Lưu và so sánh', desc: 'Lưu nhiều phương án, mở lại trong “Lịch của tôi” để so sánh.' },
    { title: 'Đánh giá', desc: 'Học xong, viết đánh giá môn học và giảng viên để giúp các bạn khoá sau.' }
]

const courseText = (course) => (typeof course === 'string' ? course : course?.name || '')

const Home = () => {
    const { user } = useAuth()
    const [jobs, setJobs] = useState(null)
    const [saved, setSaved] = useState(null)

    useEffect(() => {
        let cancelled = false
        schedulingAPI.listJobs({ page: 0, size: 5 })
            .then((res) => !cancelled && setJobs(res.data?.items || []))
            .catch(() => !cancelled && setJobs([]))
        studentAPI.getMySchedules(user?.id, null)
            .then((res) => !cancelled && setSaved(res.data || []))
            .catch(() => !cancelled && setSaved([]))
        return () => { cancelled = true }
    }, [user?.id])

    return (
        <div className="home">
            <div className="home-welcome">
                <h1 className="vku-page-title">Xin chào, {user?.name || user?.email}</h1>
                <p className="vku-page-desc">
                    Chọn môn, xếp thời khoá biểu không trùng giờ và lưu lại các phương án cho học kỳ tới.
                </p>
            </div>

            <Row gutter={[16, 16]}>
                <Col xs={24} lg={8} xl={7}>
                    <Panel title="Lối tắt">
                        <ul className="vku-arrow-list home-shortcuts">
                            {SHORTCUTS.map((item) => (
                                <li key={item.to}>
                                    <Link to={item.to}>
                                        <span className="home-shortcuts__label">{item.label}</span>
                                        <span className="home-shortcuts__desc">{item.desc}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel title="Hướng dẫn sử dụng">
                        <ol className="home-steps">
                            {STEPS.map((step) => (
                                <li key={step.title}>
                                    <strong>{step.title}.</strong> {step.desc}
                                </li>
                            ))}
                        </ol>
                    </Panel>
                </Col>

                <Col xs={24} lg={16} xl={17}>
                    <Panel title="Lần xếp lịch gần đây">
                        {jobs === null ? (
                            <Skeleton active paragraph={{ rows: 3 }} title={false} />
                        ) : jobs.length === 0 ? (
                            <p className="home-empty">
                                Chưa có lần xếp lịch tự động nào. <Link to="/select-courses">Chọn môn để bắt đầu »</Link>
                            </p>
                        ) : (
                            <>
                                <ul className="vku-arrow-list">
                                    {jobs.map((job) => (
                                        <li key={job.id} className="home-row">
                                            <Link to={`/scheduling-history/${job.id}`} className="home-row__main">
                                                {(job.courses || []).map(courseText).filter(Boolean).join(', ') || 'Xếp lịch'}
                                            </Link>
                                            <span className="home-row__tags">
                                                <JobTypeTag type={job.type} />
                                                <JobStatusTag job={job} />
                                            </span>
                                            <span className="vku-meta">{formatDateTime(job.created_at)}</span>
                                        </li>
                                    ))}
                                </ul>
                                <Link to="/scheduling-history" className="vku-more">Xem thêm »</Link>
                            </>
                        )}
                    </Panel>

                    <Panel title="Lịch đã lưu">
                        {saved === null ? (
                            <Skeleton active paragraph={{ rows: 3 }} title={false} />
                        ) : saved.length === 0 ? (
                            <p className="home-empty">
                                Bạn chưa lưu lịch nào. <Link to="/manual-schedule">Xếp lịch thủ công »</Link>
                            </p>
                        ) : (
                            <>
                                <ul className="vku-arrow-list">
                                    {saved.slice(0, 5).map((item) => {
                                        const { courseCount } = summarizeSchedule(parseSavedClasses(item))
                                        return (
                                            <li key={item.id} className="home-row">
                                                <Link to="/my-schedules" className="home-row__main">
                                                    {item.semesterName || 'Lịch học'}
                                                    {item.academicYear ? ` — ${item.academicYear}` : ''}
                                                    <span className="home-row__count"> · {courseCount} môn</span>
                                                </Link>
                                                <span className="home-row__tags">
                                                    <ScheduleKindTag saved={item} />
                                                </span>
                                                <span className="vku-meta">{formatDateTime(item.createdAt)}</span>
                                            </li>
                                        )
                                    })}
                                </ul>
                                <Link to="/my-schedules" className="vku-more">Xem thêm »</Link>
                            </>
                        )}
                    </Panel>
                </Col>
            </Row>
        </div>
    )
}

export default Home

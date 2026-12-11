import { Link } from 'react-router-dom'
import { Card } from 'antd'
import {
    ArrowRightOutlined,
    BookOutlined,
    CalendarOutlined,
    CommentOutlined,
    RightOutlined,
    SaveOutlined,
} from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import VariantSwitch, { useDesignVariant } from '../components/ui/VariantSwitch'
import './Home.css'

const FEATURES = [
    {
        key: 'courses',
        icon: BookOutlined,
        title: 'Chọn môn học',
        description: 'Tìm và chọn các môn muốn đăng ký, rồi xếp lịch tự động theo yêu cầu viết bằng tiếng Việt.',
        to: '/select-courses',
        cta: 'Bắt đầu chọn',
        tone: 'red',
    },
    {
        key: 'manual',
        icon: CalendarOutlined,
        title: 'Xếp lịch thủ công',
        description: 'Tự chọn từng lớp học theo thời gian biểu mong muốn, báo ngay khi bị trùng lịch.',
        to: '/manual-schedule',
        cta: 'Xếp lịch',
        tone: 'gold',
    },
    {
        key: 'saved',
        icon: SaveOutlined,
        title: 'Lịch đã lưu',
        description: 'Xem lại, so sánh và quản lý các phương án lịch học bạn đã lưu.',
        to: '/my-schedules',
        cta: 'Xem lịch',
        tone: 'green',
    },
    {
        key: 'reviews',
        icon: CommentOutlined,
        title: 'Đánh giá môn học',
        description: 'Đọc đánh giá của sinh viên khác về môn học, giảng viên và chia sẻ trải nghiệm của bạn.',
        to: '/reviews',
        cta: 'Xem đánh giá',
        tone: 'blue',
    },
]

const STEPS = [
    {
        title: 'Chọn môn học',
        desc: 'Tìm theo tên môn hoặc giảng viên và thêm các môn muốn đăng ký vào danh sách.',
    },
    {
        title: 'Xếp lịch',
        desc: 'Tự chọn từng lớp ở Xếp lịch thủ công, hoặc nhập yêu cầu để hệ thống xếp lịch tự động.',
    },
    {
        title: 'Lưu và so sánh',
        desc: 'Lưu nhiều phương án lịch học rồi so sánh để chọn phương án hợp với thời gian biểu của bạn.',
    },
    {
        title: 'Đánh giá môn học',
        desc: 'Học xong, chia sẻ trải nghiệm về môn học và giảng viên; xem thống kê và nhận xét tổng hợp từ sinh viên khác.',
    },
]

const VARIANT_DESCRIPTIONS = {
    a: 'Thẻ trắng, một màu nhấn đỏ',
    b: 'Giữ 4 màu, nền nhạt phẳng',
    c: 'Danh sách lối tắt',
}

// Phương án A: thẻ trắng, icon và chữ nhấn màu đỏ VKU
const FeatureCardsPlain = () => (
    <div className="home-cards">
        {FEATURES.map(({ key, icon: Icon, title, description, to, cta }) => (
            <Link key={key} to={to} className="home-card">
                <Icon className="home-card__icon" aria-hidden="true" />
                <h3 className="home-card__title">{title}</h3>
                <p className="home-card__desc">{description}</p>
                <span className="home-card__cta">
                    {cta} <ArrowRightOutlined aria-hidden="true" />
                </span>
            </Link>
        ))}
    </div>
)

// Phương án B: giữ 4 màu của bản cũ nhưng nền nhạt phẳng, không gradient
const FeatureCardsTinted = () => (
    <div className="home-cards">
        {FEATURES.map(({ key, icon: Icon, title, description, to, cta, tone }) => (
            <Link key={key} to={to} className={`home-card home-card--tinted home-card--${tone}`}>
                <Icon className="home-card__icon" aria-hidden="true" />
                <h3 className="home-card__title">{title}</h3>
                <p className="home-card__desc">{description}</p>
                <span className="home-card__button">{cta}</span>
            </Link>
        ))}
    </div>
)

// Phương án C: một khung "Lối tắt" với các dòng bấm được
const FeatureShortcuts = () => (
    <Card className="home-shortcuts" title="Lối tắt" styles={{ body: { padding: 0 } }}>
        <ul className="home-shortcuts__list">
            {FEATURES.map(({ key, icon: Icon, title, description, to }) => (
                <li key={key}>
                    <Link to={to} className="home-shortcut">
                        <span className="home-shortcut__icon" aria-hidden="true"><Icon /></span>
                        <span className="home-shortcut__text">
                            <span className="home-shortcut__title">{title}</span>
                            <span className="home-shortcut__desc">{description}</span>
                        </span>
                        <RightOutlined className="home-shortcut__arrow" aria-hidden="true" />
                    </Link>
                </li>
            ))}
        </ul>
    </Card>
)

const Home = () => {
    const { user } = useAuth()
    const [variant, setVariant] = useDesignVariant('home')

    return (
        <div>
            <section className="page-hero home-hero">
                <div>
                    {user && (
                        <div className="home-hero__greeting">
                            Xin chào, {user.name || user.email}
                        </div>
                    )}
                    <h1>VKU Schedule</h1>
                    <p className="page-hero-sub home-hero__sub">
                        Xếp lịch học, kiểm tra trùng lịch và chia sẻ đánh giá môn học cùng sinh viên VKU.
                    </p>
                </div>
            </section>

            {variant === 'a' && <FeatureCardsPlain />}
            {variant === 'b' && <FeatureCardsTinted />}
            {variant === 'c' && <FeatureShortcuts />}

            <Card title="Hướng dẫn sử dụng" className="home-steps-card">
                <ol className="home-steps">
                    {STEPS.map((step, index) => (
                        <li key={step.title} className="home-step">
                            <div className="home-step__head">
                                <span className="home-step__number" aria-hidden="true">{index + 1}</span>
                                <strong>{step.title}</strong>
                            </div>
                            <p className="home-step__desc">{step.desc}</p>
                        </li>
                    ))}
                </ol>
            </Card>

            <VariantSwitch
                label="Trang chủ"
                variant={variant}
                onChange={setVariant}
                descriptions={VARIANT_DESCRIPTIONS}
            />
        </div>
    )
}

export default Home

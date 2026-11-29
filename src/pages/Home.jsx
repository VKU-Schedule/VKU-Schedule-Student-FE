import { Card, Row, Col, Button, Typography, Space, Divider } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
    BookOutlined,
    CalendarOutlined,
    SaveOutlined,
    CommentOutlined,
    RocketOutlined,
    CheckCircleOutlined,
} from '@ant-design/icons'

const { Title, Paragraph, Text } = Typography

const Home = () => {
    const navigate = useNavigate()
    const { user } = useAuth()

    const features = [
        {
            icon: <BookOutlined style={{ fontSize: 40, color: 'var(--vku-red, #E31E24)' }} />,
            title: 'Chọn môn học',
            description: 'Tìm kiếm và chọn môn học muốn đăng ký. Hỗ trợ tối ưu lịch tự động bằng thuật toán NSGA-II.',
            action: () => navigate('/select-courses'),
            buttonText: 'Bắt đầu chọn',
            background: 'linear-gradient(135deg, #fff1f0 0%, #ffe7e7 100%)',
            borderColor: '#ffa39e',
            buttonStyle: { background: 'var(--vku-red, #E31E24)', borderColor: 'var(--vku-red, #E31E24)' },
        },
        {
            icon: <CalendarOutlined style={{ fontSize: 40, color: '#d48806' }} />,
            title: 'Xếp lịch thủ công',
            description: 'Tự tay chọn từng lớp học theo thời gian biểu mong muốn, kiểm tra xung đột trực tiếp.',
            action: () => navigate('/manual-schedule'),
            buttonText: 'Xếp lịch',
            background: 'linear-gradient(135deg, #fffbe6 0%, #fff1b8 100%)',
            borderColor: '#ffe58f',
            buttonStyle: { background: '#d48806', borderColor: '#d48806' },
        },
        {
            icon: <SaveOutlined style={{ fontSize: 40, color: '#389e0d' }} />,
            title: 'Lịch đã lưu',
            description: 'Xem lại và quản lý các phương án lịch học đã lưu. So sánh và chọn phương án tối ưu nhất.',
            action: () => navigate('/my-schedules'),
            buttonText: 'Xem lịch',
            background: 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
            borderColor: '#b7eb8f',
            buttonStyle: { background: '#389e0d', borderColor: '#389e0d' },
        },
        {
            icon: <CommentOutlined style={{ fontSize: 40, color: '#1677ff' }} />,
            title: 'Đánh giá môn học',
            description: 'Chia sẻ trải nghiệm học tập, xem đánh giá từ sinh viên khác và thống kê cảm xúc theo môn học.',
            action: () => navigate('/reviews'),
            buttonText: 'Xem đánh giá',
            background: 'linear-gradient(135deg, #e6f4ff 0%, #bae0ff 100%)',
            borderColor: '#91caff',
            buttonStyle: { background: '#1677ff', borderColor: '#1677ff' },
        },
    ]

    const steps = [
        {
            number: '1',
            color: 'var(--vku-red, #E31E24)',
            bg: '#fff1f0',
            border: 'var(--vku-red, #E31E24)',
            title: 'Chọn môn học',
            desc: 'Tìm kiếm và thêm các môn học muốn đăng ký vào danh sách. Hệ thống hỗ trợ tìm kiếm theo tên môn hoặc giảng viên.',
        },
        {
            number: '2',
            color: '#d48806',
            bg: '#fffbe6',
            border: '#d48806',
            title: 'Xếp lịch',
            desc: 'Chọn xếp lịch thủ công để tự chọn từng lớp, hoặc dùng tính năng tối ưu tự động NSGA-II để hệ thống gợi ý lịch tốt nhất.',
        },
        {
            number: '3',
            color: '#389e0d',
            bg: '#f6ffed',
            border: '#389e0d',
            title: 'Lưu & so sánh',
            desc: 'Lưu lại nhiều phương án lịch học khác nhau để so sánh và chọn ra phương án phù hợp nhất với thời gian biểu cá nhân.',
        },
        {
            number: '4',
            color: '#1677ff',
            bg: '#e6f4ff',
            border: '#1677ff',
            title: 'Đánh giá môn học',
            desc: 'Sau khi học xong, chia sẻ trải nghiệm của bạn về môn học và giảng viên. Xem thống kê cảm xúc và phân tích AI từ cộng đồng sinh viên.',
        },
    ]

    return (
        <div>
            {/* Hero banner */}
            <div
                style={{
                    textAlign: 'center',
                    marginBottom: 40,
                    padding: '48px 24px',
                    background: 'linear-gradient(135deg, var(--vku-red, #E31E24) 0%, var(--vku-navy, #2B3990) 100%)',
                    borderRadius: 16,
                    color: 'white',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                }}
            >
                {user && (
                    <Text
                        style={{
                            display: 'block',
                            color: 'rgba(255,255,255,0.75)',
                            fontSize: 14,
                            marginBottom: 8,
                            letterSpacing: 0.5,
                        }}
                    >
                        Xin chào, {user.name || user.email} 👋
                    </Text>
                )}
                <Title level={1} style={{ color: 'white', marginBottom: 12, fontWeight: 700, fontSize: 32 }}>
                    VKU Schedule
                </Title>
                <Paragraph
                    style={{ fontSize: 16, color: 'rgba(255,255,255,0.88)', margin: '0 auto', maxWidth: 560 }}
                >
                    Hệ thống xếp lịch học thông minh — tối ưu hóa thời gian biểu, tránh xung đột lịch và chia sẻ trải nghiệm học tập cùng cộng đồng sinh viên VKU.
                </Paragraph>
            </div>

            {/* Feature cards */}
            <Row gutter={[20, 20]} style={{ marginBottom: 40 }}>
                {features.map((feature, index) => (
                    <Col xs={24} sm={12} xl={6} key={index}>
                        <Card
                            hoverable
                            style={{
                                height: '100%',
                                background: feature.background,
                                border: `1px solid ${feature.borderColor}`,
                                borderRadius: 12,
                                transition: 'transform 0.2s, box-shadow 0.2s',
                            }}
                            bodyStyle={{ padding: '28px 24px', height: '100%' }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)'
                                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)'
                                e.currentTarget.style.boxShadow = 'none'
                            }}
                        >
                            <Space direction="vertical" size={16} style={{ width: '100%', height: '100%' }}>
                                <div>{feature.icon}</div>
                                <div>
                                    <Title level={4} style={{ margin: '0 0 8px 0' }}>
                                        {feature.title}
                                    </Title>
                                    <Paragraph type="secondary" style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                                        {feature.description}
                                    </Paragraph>
                                </div>
                                <Button
                                    type="primary"
                                    size="middle"
                                    onClick={feature.action}
                                    style={{ ...feature.buttonStyle, marginTop: 'auto' }}
                                    icon={<RocketOutlined />}
                                >
                                    {feature.buttonText}
                                </Button>
                            </Space>
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* How to use */}
            <Card
                style={{ borderRadius: 12 }}
                bodyStyle={{ padding: '28px 32px' }}
            >
                <Space align="center" size={10} style={{ marginBottom: 20 }}>
                    <CheckCircleOutlined style={{ fontSize: 20, color: 'var(--vku-red, #E31E24)' }} />
                    <Title level={4} style={{ margin: 0 }}>Hướng dẫn sử dụng</Title>
                </Space>

                <Row gutter={[16, 16]}>
                    {steps.map((step) => (
                        <Col xs={24} sm={12} xl={6} key={step.number}>
                            <div
                                style={{
                                    padding: '16px 20px',
                                    background: step.bg,
                                    borderRadius: 10,
                                    borderLeft: `4px solid ${step.border}`,
                                    height: '100%',
                                }}
                            >
                                <Space align="center" size={8} style={{ marginBottom: 8 }}>
                                    <div
                                        style={{
                                            width: 26,
                                            height: 26,
                                            borderRadius: '50%',
                                            background: step.color,
                                            color: 'white',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: 13,
                                            fontWeight: 700,
                                            flexShrink: 0,
                                        }}
                                    >
                                        {step.number}
                                    </div>
                                    <Text strong style={{ color: step.color }}>
                                        {step.title}
                                    </Text>
                                </Space>
                                <Text type="secondary" style={{ fontSize: 13, lineHeight: 1.6, display: 'block' }}>
                                    {step.desc}
                                </Text>
                            </div>
                        </Col>
                    ))}
                </Row>
            </Card>
        </div>
    )
}

export default Home

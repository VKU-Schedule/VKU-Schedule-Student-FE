import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Space, Badge } from 'antd'
import {
    HomeOutlined,
    BookOutlined,
    CalendarOutlined,
    SaveOutlined,
    UserOutlined,
    LogoutOutlined,
    CommentOutlined,
    HistoryOutlined
} from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'
import { SchedulingJobsProvider, useSchedulingJobs } from '../../contexts/SchedulingJobsContext'

const { Header, Sider, Content } = Layout

const StudentLayoutContent = () => {
    const [collapsed, setCollapsed] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const { user, logout } = useAuth()
    const { activeCount } = useSchedulingJobs()

    const menuItems = [
        {
            key: '/home',
            icon: <HomeOutlined />,
            label: 'Trang chủ'
        },
        {
            key: '/select-courses',
            icon: <BookOutlined />,
            label: 'Chọn môn học'
        },
        {
            key: '/manual-schedule',
            icon: <CalendarOutlined />,
            label: 'Xếp lịch thủ công'
        },
        {
            key: '/my-schedules',
            icon: <SaveOutlined />,
            label: 'Lịch của tôi'
        },
        {
            key: '/scheduling-history',
            icon: <HistoryOutlined />,
            label: (
                <Space>
                    Lịch sử xếp lịch
                    {/* Số lần xếp lịch đang chạy nền */}
                    <Badge count={activeCount} size="small" />
                </Space>
            )
        },
        {
            key: '/reviews',
            icon: <CommentOutlined />,
            label: 'Đánh giá môn học'
        }
    ]

    // Trang con (vd. /scheduling-history/:id) vẫn sáng mục cha
    const selectedKey = menuItems
        .map((item) => item.key)
        .find((key) => location.pathname === key || location.pathname.startsWith(`${key}/`)) || location.pathname

    const handleMenuClick = ({ key }) => {
        navigate(key)
    }

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const userMenuItems = [
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: 'Thông tin cá nhân'
        },
        {
            type: 'divider'
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Đăng xuất',
            onClick: handleLogout
        }
    ]

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={setCollapsed}
                style={{
                    background: 'var(--vku-navy)',
                    // Giữ sidebar đứng yên khi cuộn nội dung
                    position: 'sticky',
                    top: 0,
                    insetInlineStart: 0,
                    height: '100vh',
                    overflow: 'auto'
                }}
            >
                <div style={{
                    height: 64,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--vku-red)',
                    color: 'white',
                    fontSize: collapsed ? 16 : 20,
                    fontWeight: 'bold'
                }}>
                    {collapsed ? 'VKU' : 'VKU Schedule'}
                </div>
                <Menu
                    theme="dark"
                    mode="inline"
                    selectedKeys={[selectedKey]}
                    items={menuItems}
                    onClick={handleMenuClick}
                    style={{
                        background: 'var(--vku-navy)',
                        borderRight: 0
                    }}
                />
            </Sider>
            {/* minWidth 0: nội dung rộng (bảng lịch) không được kéo cả trang cuộn ngang */}
            <Layout style={{ minWidth: 0 }}>
                <Header style={{
                    padding: '0 24px',
                    background: 'var(--vku-navy)',
                    borderBottom: '1px solid var(--vku-navy-700)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <h2 style={{
                        margin: 0,
                        color: 'white',
                        fontWeight: 700,
                        fontSize: 20
                    }}>
                        Hệ Thống Xếp Lịch Học VKU
                    </h2>

                    <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                        <button
                            type="button"
                            className="sl-user-btn"
                            aria-label={`Tài khoản ${user?.name || ''}`.trim()}
                        >
                            <Avatar
                                src={user?.picture}
                                icon={<UserOutlined />}
                                style={{
                                    background: 'var(--vku-yellow)',
                                    color: 'var(--text-dark)'
                                }}
                            />
                            <span style={{ color: 'white', fontWeight: 500 }}>
                                {user?.name}
                            </span>
                        </button>
                    </Dropdown>
                </Header>
                <Content style={{
                    margin: '24px 16px',
                    padding: 24,
                    background: 'var(--bg-grey)',
                    minHeight: 280
                }}>
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    )
}

// Theo dõi job xếp lịch chạy nền trên mọi trang của sinh viên
const StudentLayout = () => (
    <SchedulingJobsProvider>
        <StudentLayoutContent />
    </SchedulingJobsProvider>
)

export default StudentLayout

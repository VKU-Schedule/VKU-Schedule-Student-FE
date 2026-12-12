import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Space, Badge, Button } from 'antd'
import {
    HomeOutlined,
    BookOutlined,
    CalendarOutlined,
    SaveOutlined,
    UserOutlined,
    LogoutOutlined,
    CommentOutlined,
    HistoryOutlined,
    MenuOutlined
} from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'
import { SchedulingJobsProvider, useSchedulingJobs } from '../../contexts/SchedulingJobsContext'

const { Header, Sider, Content } = Layout

// Cùng mốc với breakpoint "lg" của antd (dưới 992px)
const isNarrowScreen = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 991.98px)').matches

const StudentLayoutContent = () => {
    // Dưới 992px sidebar thành menu trượt đè lên nội dung, mở bằng nút trên header.
    // Đọc kích thước ngay từ đầu để trên điện thoại menu không mở ra rồi mới đóng lại.
    const [collapsed, setCollapsed] = useState(isNarrowScreen)
    const [isMobile, setIsMobile] = useState(isNarrowScreen)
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
            label: 'Xếp lịch tự động'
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
        if (isMobile) setCollapsed(true)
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
                breakpoint="lg"
                onBreakpoint={(broken) => {
                    setIsMobile(broken)
                    setCollapsed(broken)
                }}
                collapsedWidth={isMobile ? 0 : 80}
                trigger={isMobile ? null : undefined}
                style={{
                    background: 'var(--vku-navy)',
                    // Giữ sidebar đứng yên khi cuộn nội dung; trên màn hẹp thì đè lên nội dung
                    position: isMobile ? 'fixed' : 'sticky',
                    zIndex: isMobile ? 1001 : undefined,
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
                    background: 'linear-gradient(135deg, var(--vku-red) 0%, var(--vku-navy) 100%)',
                    color: 'white',
                    fontSize: collapsed ? 16 : 20,
                    fontWeight: 'bold',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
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
            {isMobile && !collapsed && (
                <div className="sl-backdrop" aria-hidden="true" onClick={() => setCollapsed(true)} />
            )}
            {/* minWidth 0: nội dung rộng (bảng lịch) không được kéo cả trang cuộn ngang */}
            <Layout style={{ minWidth: 0 }}>
                <Header className="sl-header" style={{
                    background: 'linear-gradient(135deg, var(--vku-navy) 0%, var(--vku-navy-700) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                }}>
                    <div className="sl-header-left">
                        {isMobile && (
                            <Button
                                type="text"
                                className="sl-menu-btn"
                                icon={<MenuOutlined />}
                                aria-label={collapsed ? 'Mở menu' : 'Đóng menu'}
                                aria-expanded={!collapsed}
                                onClick={() => setCollapsed((value) => !value)}
                            />
                        )}
                        <h2 className="sl-header-title">
                            {isMobile ? 'VKU Schedule' : 'Hệ Thống Xếp Lịch Học VKU'}
                        </h2>
                    </div>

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
                            <span className="sl-user-name">
                                {user?.name}
                            </span>
                        </button>
                    </Dropdown>
                </Header>
                <Content className="sl-content">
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

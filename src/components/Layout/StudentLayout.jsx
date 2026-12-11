import { useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { Avatar, Dropdown, Badge, Drawer } from 'antd'
import { UserOutlined, LogoutOutlined, MenuOutlined, DownOutlined } from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'
import { SchedulingJobsProvider, useSchedulingJobs } from '../../contexts/SchedulingJobsContext'
import './StudentLayout.css'

const NAV_ITEMS = [
    { to: '/home', label: 'Trang chủ' },
    { to: '/select-courses', label: 'Chọn môn học' },
    { to: '/manual-schedule', label: 'Xếp lịch thủ công' },
    { to: '/my-schedules', label: 'Lịch của tôi' },
    { to: '/scheduling-history', label: 'Lịch sử xếp lịch', showJobs: true },
    { to: '/reviews', label: 'Đánh giá môn học' }
]

// Giống dải trên cùng của Daotao VKU
const PORTAL_LINKS = [
    { href: 'https://daotao.vku.udn.vn', label: 'Cổng đào tạo' },
    { href: 'https://lichtuan.vku.udn.vn', label: 'Lịch tuần' },
    { href: 'https://elearning2.vku.udn.vn', label: 'E-learning' },
    { href: 'https://vku.udn.vn', label: 'Tin tức' }
]

const StudentLayoutContent = () => {
    const [drawerOpen, setDrawerOpen] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const { user, logout } = useAuth()
    const { activeCount } = useSchedulingJobs()

    // Trang con (vd. /scheduling-history/:id) vẫn sáng mục cha
    const isActive = (to) => location.pathname === to || location.pathname.startsWith(`${to}/`)

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const userMenuItems = [
        { key: 'profile', icon: <UserOutlined />, label: 'Thông tin cá nhân' },
        { type: 'divider' },
        { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', onClick: handleLogout }
    ]

    const renderLinks = (onNavigate) => NAV_ITEMS.map((item) => (
        <li key={item.to}>
            <NavLink
                to={item.to}
                className={isActive(item.to) ? 'sl-nav__link is-active' : 'sl-nav__link'}
                aria-current={isActive(item.to) ? 'page' : undefined}
                onClick={onNavigate}
            >
                {item.label}
                {/* Số lần xếp lịch đang chạy nền */}
                {item.showJobs && activeCount > 0 && (
                    <Badge
                        count={activeCount}
                        size="small"
                        className="sl-nav__badge"
                        title={`${activeCount} lần xếp lịch đang chạy`}
                    />
                )}
            </NavLink>
        </li>
    ))

    return (
        <div className="sl">
            <div className="sl-topbar">
                <div className="sl-container sl-topbar__inner">
                    <ul className="sl-topbar__links" aria-label="Liên kết của trường">
                        {PORTAL_LINKS.map((link) => (
                            <li key={link.href}>
                                <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                            </li>
                        ))}
                    </ul>
                    <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                        <button type="button" className="sl-user" aria-label="Tài khoản">
                            <Avatar size={24} src={user?.picture} icon={<UserOutlined />} className="sl-user__avatar" />
                            <span className="sl-user__name">{user?.name || user?.email}</span>
                            <DownOutlined className="sl-user__caret" />
                        </button>
                    </Dropdown>
                </div>
            </div>

            <header className="sl-brand">
                <div className="sl-container sl-brand__inner">
                    <NavLink to="/home" className="sl-brand__link" aria-label="Về trang chủ">
                        <img src="/vku-mark.png" alt="VKU" className="sl-brand__mark" width="94" height="60" />
                        <span className="sl-brand__text">
                            <span className="sl-brand__line sl-brand__line--red">Đại học Đà Nẵng</span>
                            <span className="sl-brand__line sl-brand__line--orange">
                                Trường ĐH Công nghệ Thông tin và Truyền thông Việt - Hàn
                            </span>
                            <span className="sl-brand__line sl-brand__line--navy">Hệ thống xếp lịch học</span>
                        </span>
                    </NavLink>
                    <button
                        type="button"
                        className="sl-burger"
                        aria-label="Mở menu"
                        onClick={() => setDrawerOpen(true)}
                    >
                        <MenuOutlined />
                        {activeCount > 0 && <span className="sl-burger__dot" />}
                    </button>
                </div>
            </header>

            <nav className="sl-nav" aria-label="Menu chính">
                <ul className="sl-container sl-nav__list">
                    {renderLinks()}
                </ul>
            </nav>

            <Drawer
                title="Menu"
                placement="right"
                width={280}
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                className="sl-drawer"
            >
                <ul className="sl-drawer__list">
                    {renderLinks(() => setDrawerOpen(false))}
                </ul>
            </Drawer>

            {/* minWidth 0: nội dung rộng (bảng lịch) không được kéo cả trang cuộn ngang */}
            <main className="sl-container sl-main">
                <Outlet />
            </main>

            <footer className="sl-footer">
                <div className="sl-container">
                    <strong>Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn</strong>
                    <span>470 Trần Đại Nghĩa, Phường Ngũ Hành Sơn, TP. Đà Nẵng</span>
                </div>
            </footer>
        </div>
    )
}

// Theo dõi job xếp lịch chạy nền trên mọi trang của sinh viên
const StudentLayout = () => (
    <SchedulingJobsProvider>
        <StudentLayoutContent />
    </SchedulingJobsProvider>
)

export default StudentLayout

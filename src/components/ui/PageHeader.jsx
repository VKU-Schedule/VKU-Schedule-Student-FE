import { Link } from 'react-router-dom'

// Đầu trang: breadcrumb "Trang chủ › …", tiêu đề, mô tả ngắn và nút phụ
const PageHeader = ({ title, description, crumbs = [], actions }) => (
    <header className="vku-page-header">
        <div>
            <nav aria-label="Đường dẫn">
                <ol className="vku-breadcrumb">
                    <li><Link to="/home">Trang chủ</Link></li>
                    {crumbs.map((crumb) => (
                        <li key={crumb.label}>
                            {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
                        </li>
                    ))}
                    <li aria-current="page">{title}</li>
                </ol>
            </nav>
            <h1 className="vku-page-title">{title}</h1>
            {description && <p className="vku-page-desc">{description}</p>}
        </div>
        {actions && <div className="vku-page-actions">{actions}</div>}
    </header>
)

export default PageHeader

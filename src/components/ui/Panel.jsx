// Khối nội dung kiểu Daotao VKU: tiêu đề nền xám, viền trái vàng
const Panel = ({ title, icon, extra, children, flush = false, className = '', bodyClassName = '', as: Tag = 'section', ...rest }) => (
    <Tag className={`vku-panel ${className}`.trim()} {...rest}>
        {(title || extra) && (
            <div className="vku-panel__title">
                {title && (
                    <h2 className="vku-panel__heading">
                        {icon && <span className="vku-panel__icon" aria-hidden="true">{icon} </span>}
                        {title}
                    </h2>
                )}
                {extra && <div className="vku-panel__extra">{extra}</div>}
            </div>
        )}
        <div className={`vku-panel__body ${flush ? 'vku-panel__body--flush' : ''} ${bodyClassName}`.trim()}>
            {children}
        </div>
    </Tag>
)

export default Panel

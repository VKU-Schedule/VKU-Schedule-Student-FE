// Trạng thái rỗng: icon xám, một câu, một nút hành động
const EmptyState = ({ icon, title, description, action }) => (
    <div className="empty-state">
        {icon && <div className="empty-state-icon" aria-hidden="true">{icon}</div>}
        {title && <div className="empty-state-title">{title}</div>}
        {description && <div className="empty-state-description">{description}</div>}
        {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
)

export default EmptyState

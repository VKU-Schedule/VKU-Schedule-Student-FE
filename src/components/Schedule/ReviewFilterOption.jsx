import { Checkbox } from 'antd'

// Tuỳ chọn lọc giảng viên theo đánh giá: bỏ tick thì Scheduling Service không gọi Review Service (`use_reviews: false`)
const ReviewFilterOption = ({ checked, onChange, style }) => (
    <div
        style={{
            padding: '10px 12px',
            border: '1px solid var(--border)',
            borderRadius: 8,
            background: 'var(--white)',
            ...style
        }}
    >
        <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)}>
            <strong>Lọc giảng viên theo đánh giá của sinh viên</strong>
        </Checkbox>
        <div style={{ marginLeft: 24, marginTop: 2, fontSize: 12, color: 'var(--text-muted)' }}>
            {checked
                ? 'Yêu cầu như "giảng viên dạy dễ hiểu" sẽ được đối chiếu với review của sinh viên (Review Service).'
                : 'Không dùng review: các yêu cầu về đánh giá giảng viên sẽ bị bỏ qua, xếp lịch nhanh hơn.'}
        </div>
    </div>
)

export default ReviewFilterOption

import { Typography, Tag } from 'antd'
import { CommentOutlined } from '@ant-design/icons'
import Panel from '../ui/Panel'

const { Paragraph } = Typography

/**
 * Khối tóm tắt các đánh giá của một môn học + giảng viên
 *
 * Props:
 *   summary      - Nội dung tóm tắt (string)
 *   totalReviews - Tổng số review (number)
 *   subject      - Tên môn học (string)
 *   lecture      - Tên giảng viên (string)
 */
const SummaryCard = ({ summary, totalReviews, subject, lecture }) => {
    const isEmpty =
        !summary || summary === 'Chưa có đánh giá nào cho môn học này'

    return (
        <Panel
            title={
                <>
                    Tóm tắt đánh giá
                    {subject && lecture && <span className="rv-context"> · {subject} — {lecture}</span>}
                </>
            }
            extra={totalReviews > 0 && <Tag icon={<CommentOutlined />}>{totalReviews} đánh giá</Tag>}
        >
            <Paragraph
                style={{
                    margin: 0,
                    color: isEmpty ? 'var(--text-muted)' : 'var(--text)',
                    fontStyle: isEmpty ? 'italic' : 'normal',
                    lineHeight: 1.7,
                }}
            >
                {summary || 'Chưa có đánh giá nào cho môn học này'}
            </Paragraph>
        </Panel>
    )
}

export default SummaryCard

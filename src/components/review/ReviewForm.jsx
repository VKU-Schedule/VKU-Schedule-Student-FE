import { useState } from 'react'
import { Card, Input, Button, Alert, Typography, Space, message } from 'antd'
import { SendOutlined, EditOutlined } from '@ant-design/icons'
import { validateReview } from '../../services/guardrailsService'
import { createReview } from '../../services/reviewService'

const { TextArea } = Input
const { Title } = Typography

/**
 * Form đăng review môn học
 *
 * Props:
 *   subject    - Tên môn học (string, bắt buộc)
 *   lecture    - Tên giảng viên (string, bắt buộc)
 *   onSuccess  - callback() sau khi đăng review thành công (để refresh danh sách)
 */
const ReviewForm = ({ subject, lecture, onSuccess }) => {
    const [text, setText] = useState('')
    const [loading, setLoading] = useState(false)
    const [validationError, setValidationError] = useState(null)

    const handleSubmit = async () => {
        const trimmed = text.trim()

        if (!trimmed) {
            setValidationError('Vui lòng nhập nội dung đánh giá trước khi gửi.')
            return
        }

        if (!subject || !lecture) {
            setValidationError('Vui lòng chọn môn học và giảng viên trước khi đăng đánh giá.')
            return
        }

        setLoading(true)
        setValidationError(null)

        try {
            // Bước 1: Kiểm duyệt nội dung qua Guardrails
            const guardrailsRes = await validateReview(trimmed)
            const { is_valid, message: guardMessage } = guardrailsRes.data

            if (!is_valid) {
                setValidationError(
                    guardMessage ||
                    'Nội dung đánh giá không hợp lệ. Vui lòng chỉnh sửa và thử lại.'
                )
                return
            }

            // Bước 2: Gửi review lên VKU_Review_BE
            await createReview(trimmed, subject, lecture)

            message.success('Đánh giá của bạn đã được gửi thành công!')
            setText('')
            setValidationError(null)

            if (onSuccess) {
                onSuccess()
            }
        } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message || err?.response?.data?.error

            if (status === 422) {
                setValidationError(
                    serverMsg || 'Nội dung đánh giá không vượt qua kiểm duyệt. Vui lòng chỉnh sửa.'
                )
            } else if (status === 503) {
                setValidationError(
                    'Dịch vụ phân tích cảm xúc hiện không khả dụng. Vui lòng thử lại sau.'
                )
            } else {
                setValidationError(
                    serverMsg || 'Đã xảy ra lỗi khi gửi đánh giá. Vui lòng thử lại.'
                )
            }
        } finally {
            setLoading(false)
        }
    }

    const isDisabled = !subject || !lecture

    return (
        <Card
            style={{ borderRadius: 12 }}
            bodyStyle={{ padding: '20px 24px' }}
        >
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Space align="center" size={8}>
                    <EditOutlined style={{ fontSize: 18, color: 'var(--vku-red, #c0392b)' }} />
                    <Title level={5} style={{ margin: 0 }}>
                        Viết đánh giá
                    </Title>
                </Space>

                {isDisabled && (
                    <Alert
                        message="Vui lòng chọn môn học và giảng viên để bắt đầu viết đánh giá."
                        type="info"
                        showIcon
                    />
                )}

                {validationError && (
                    <Alert
                        message={validationError}
                        type="error"
                        showIcon
                        closable
                        onClose={() => setValidationError(null)}
                    />
                )}

                <TextArea
                    rows={4}
                    placeholder="Chia sẻ trải nghiệm học tập của bạn về môn học và giảng viên này... (ví dụ: phong cách giảng dạy, bài tập, tài liệu, chấm điểm...)"
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value)
                        if (validationError) setValidationError(null)
                    }}
                    disabled={isDisabled || loading}
                    maxLength={1000}
                    showCount
                    style={{ resize: 'vertical', minHeight: 100 }}
                />

                <Button
                    type="primary"
                    icon={<SendOutlined />}
                    loading={loading}
                    onClick={handleSubmit}
                    disabled={isDisabled || !text.trim()}
                    style={{ alignSelf: 'flex-end' }}
                >
                    Gửi đánh giá
                </Button>
            </Space>
        </Card>
    )
}

export default ReviewForm

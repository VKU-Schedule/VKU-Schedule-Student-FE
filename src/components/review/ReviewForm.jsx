import { useEffect, useMemo, useState } from 'react'
import { Card, Input, Button, Alert, Typography, Space, Select, message } from 'antd'
import { SendOutlined, EditOutlined } from '@ant-design/icons'
import { validateReview } from '../../services/guardrailsService'
import { createReview } from '../../services/reviewService'
import { studentAPI } from '../../services/api'

const { TextArea } = Input
const { Title, Text } = Typography

/** Bỏ dấu tiếng Việt + chữ thường, để gõ "lap trinh" vẫn ra "Lập trình". */
const normalize = (text = '') =>
    String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

const filterOption = (input, option) => normalize(option?.label).includes(normalize(input))

const byName = (a, b) => a.localeCompare(b, 'vi')

/**
 * Form đăng review: sinh viên chọn môn học và/hoặc giảng viên (cần ít nhất một), rồi viết nội dung.
 * Danh sách môn + giảng viên lấy từ thời khoá biểu (User Service `/api/student/review-targets`).
 *
 * Props:
 *   subject    - Môn đang lọc ở trang (giá trị mặc định cho ô Môn học, tùy chọn)
 *   lecture    - Giảng viên đang lọc ở trang (giá trị mặc định cho ô Giảng viên, tùy chọn)
 *   onSuccess  - callback({ subject, lecture }) sau khi đăng thành công (để refresh danh sách)
 */
const ReviewForm = ({ subject: defaultSubject = null, lecture: defaultLecture = null, onSuccess }) => {
    const [targets, setTargets] = useState([])
    const [loadingTargets, setLoadingTargets] = useState(false)
    const [subject, setSubject] = useState(defaultSubject)
    const [lecture, setLecture] = useState(defaultLecture)
    const [text, setText] = useState('')
    const [loading, setLoading] = useState(false)
    const [validationError, setValidationError] = useState(null)

    useEffect(() => {
        setLoadingTargets(true)
        studentAPI
            .getReviewTargets()
            .then((res) => setTargets(Array.isArray(res.data) ? res.data : []))
            .catch(() => setTargets([]))
            .finally(() => setLoadingTargets(false))
    }, [])

    // Bộ lọc của trang đổi → điền sẵn vào form
    useEffect(() => setSubject(defaultSubject), [defaultSubject])
    useEffect(() => setLecture(defaultLecture), [defaultLecture])

    // Chọn môn → chỉ giảng viên dạy môn đó; chọn giảng viên → chỉ môn giảng viên đó dạy.
    // Giá trị đang chọn mà không có trong thời khoá biểu (vd. từ bộ lọc trang) vẫn giữ trong danh sách.
    const subjectOptions = useMemo(() => {
        const names = targets
            .filter((t) => !lecture || (t.instructors ?? []).includes(lecture))
            .map((t) => t.courseName)
        if (subject && !names.includes(subject)) names.push(subject)
        return [...new Set(names)].sort(byName).map((name) => ({ value: name, label: name }))
    }, [targets, lecture, subject])

    const lectureOptions = useMemo(() => {
        const names = targets
            .filter((t) => !subject || t.courseName === subject)
            .flatMap((t) => t.instructors ?? [])
        if (lecture && !names.includes(lecture)) names.push(lecture)
        return [...new Set(names)].sort(byName).map((name) => ({ value: name, label: name }))
    }, [targets, subject, lecture])

    const hasTarget = !!subject || !!lecture

    const handleSubmit = async () => {
        const trimmed = text.trim()

        if (!hasTarget) {
            setValidationError('Vui lòng chọn ít nhất môn học hoặc giảng viên.')
            return
        }
        if (!trimmed) {
            setValidationError('Vui lòng nhập nội dung đánh giá trước khi gửi.')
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

            // Bước 2: Gửi review lên Review Service
            await createReview(trimmed, subject, lecture)

            message.success('Đánh giá của bạn đã được gửi thành công!')
            setText('')
            setValidationError(null)
            onSuccess?.({ subject, lecture })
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

    return (
        <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: '20px 24px' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Space align="center" size={8}>
                    <EditOutlined style={{ fontSize: 18, color: 'var(--vku-red, #c0392b)' }} />
                    <Title level={5} style={{ margin: 0 }}>
                        Viết đánh giá
                    </Title>
                </Space>

                <div>
                    <Text strong style={{ display: 'block', marginBottom: 4 }}>
                        Môn học
                    </Text>
                    <Select
                        placeholder="Chọn môn học"
                        style={{ width: '100%' }}
                        allowClear
                        showSearch
                        filterOption={filterOption}
                        options={subjectOptions}
                        value={subject}
                        onChange={(value) => {
                            setSubject(value ?? null)
                            if (validationError) setValidationError(null)
                        }}
                        loading={loadingTargets}
                        disabled={loading}
                        notFoundContent="Không tìm thấy môn học"
                    />
                </div>

                <div>
                    <Text strong style={{ display: 'block', marginBottom: 4 }}>
                        Giảng viên
                    </Text>
                    <Select
                        placeholder={subject ? `Giảng viên dạy ${subject}` : 'Chọn giảng viên'}
                        style={{ width: '100%' }}
                        allowClear
                        showSearch
                        filterOption={filterOption}
                        options={lectureOptions}
                        value={lecture}
                        onChange={(value) => {
                            setLecture(value ?? null)
                            if (validationError) setValidationError(null)
                        }}
                        loading={loadingTargets}
                        disabled={loading}
                        notFoundContent="Không tìm thấy giảng viên"
                    />
                </div>

                {!hasTarget && (
                    <Text type="secondary" style={{ fontSize: 13 }}>
                        Chọn ít nhất <Text strong>môn học</Text> hoặc <Text strong>giảng viên</Text> để viết đánh giá.
                    </Text>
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
                    placeholder="Chia sẻ trải nghiệm học tập của bạn về môn học hoặc giảng viên này... (ví dụ: phong cách giảng dạy, bài tập, tài liệu, chấm điểm...)"
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value)
                        if (validationError) setValidationError(null)
                    }}
                    disabled={loading}
                    maxLength={1000}
                    showCount
                    style={{ resize: 'vertical', minHeight: 100 }}
                />

                <Button
                    type="primary"
                    icon={<SendOutlined />}
                    loading={loading}
                    onClick={handleSubmit}
                    disabled={!hasTarget || !text.trim()}
                    style={{ alignSelf: 'flex-end' }}
                >
                    Gửi đánh giá
                </Button>
            </Space>
        </Card>
    )
}

export default ReviewForm

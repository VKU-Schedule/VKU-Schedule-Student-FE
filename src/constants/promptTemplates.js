// Mẫu câu gợi ý ở bước "Nhập sở thích" (trang Chọn môn và modal Chỉnh sửa và xếp lại)
export const PROMPT_TEMPLATES = [
    { label: 'Học buổi sáng', text: 'tôi thích học buổi sáng' },
    { label: 'Học buổi chiều', text: 'tôi thích học buổi chiều' },
    { label: 'Không học cuối tuần', text: 'không học thứ bảy và chủ nhật' },
    { label: 'Tập trung trong tuần', text: 'tôi muốn học tập trung từ thứ hai đến thứ sáu' },
    { label: 'Không khoảng trống', text: 'tránh khoảng trống giữa các tiết học' }
]

// Nối một câu mẫu vào câu yêu cầu đang có
export const appendTemplate = (prompt, text) => (prompt ? `${prompt}, ${text}` : text)

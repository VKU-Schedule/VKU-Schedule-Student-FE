// Những loại yêu cầu mà hệ thống phân tích prompt (Scheduling Service) hiểu được và chưa hiểu được.
// Nguồn: VKU-Schedule-SERVER-NSGA2/app/scheduling/vocab.py (thuộc tính, chỉ số, quan hệ, buổi, giờ tiết)
// và docs/specs/json_v2/llm-guide.md (câu mẫu, mức độ, các ý model chép vào `unsupported`).
// Backend thêm thuộc tính / chỉ số / quan hệ mới thì sửa file này cho khớp.

import {
    CalendarOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    LayoutOutlined,
    LinkOutlined,
    UserOutlined,
} from '@ant-design/icons'

// prefer / avoid theo 13 thuộc tính, limit theo 6 chỉ số, relation theo 3 loại
export const SUPPORTED_GROUPS = [
    {
        key: 'day',
        title: 'Thứ & buổi',
        icon: CalendarOutlined,
        items: [
            {
                label: 'Thứ trong tuần',
                detail: 'Thứ 2 … chủ nhật, "cuối tuần", "ngày thường"',
                examples: ['không học thứ 7', 'muốn học vào ngày thường']
            },
            {
                label: 'Buổi',
                detail: 'Sáng (tiết 1–5), chiều (6–10), sáng sớm (1–2), chiều muộn (8–10)',
                examples: ['tôi thích học buổi sáng', 'tránh học chiều muộn']
            }
        ]
    },
    {
        key: 'time',
        title: 'Tiết & giờ',
        icon: ClockCircleOutlined,
        items: [
            {
                label: 'Tiết học',
                detail: 'Một tiết hay một khoảng tiết',
                examples: ['tránh tiết 1–2']
            },
            {
                label: 'Tiết bắt đầu / kết thúc',
                detail: 'Lớp bắt đầu từ tiết nào, xong trước tiết nào',
                examples: ['bắt đầu từ tiết 3', 'xong trước tiết 9']
            },
            {
                label: 'Giờ bắt đầu / kết thúc',
                detail: 'Tiết 1 bắt đầu 7:30, tiết 6 bắt đầu 13:00, mỗi tiết 50 phút',
                examples: ['chỉ học sau 8 giờ', 'về trước 4 giờ chiều']
            },
            {
                label: 'Độ dài một buổi học',
                detail: 'Số tiết của một buổi',
                examples: ['không thích lớp từ 4 tiết trở lên']
            }
        ]
    },
    {
        key: 'people',
        title: 'Giảng viên & lớp',
        icon: UserOutlined,
        items: [
            {
                label: 'Giảng viên theo tên',
                detail: 'Tên như bạn hay gọi: "cô Mai Nga", "thầy Sơn"',
                examples: ['muốn học cô Mai Nga', 'tránh thầy Sơn']
            },
            {
                label: 'Giảng viên theo đánh giá',
                detail: 'Tính chất của giảng viên, đối chiếu với review của sinh viên',
                examples: ['muốn học giảng viên dạy dễ hiểu', 'không muốn giảng viên chấm điểm khắt khe']
            },
            {
                label: 'Nhóm lớp',
                detail: 'Số nhóm của lớp học phần',
                examples: ['muốn học nhóm 2']
            },
            {
                label: 'Ngôn ngữ giảng dạy',
                detail: 'Tiếng Việt hoặc tiếng Anh',
                examples: ['thích lớp tiếng Anh']
            }
        ]
    },
    {
        key: 'place',
        title: 'Địa điểm',
        icon: EnvironmentOutlined,
        items: [
            {
                label: 'Khu học',
                detail: 'Khu K hoặc khu V',
                examples: ['thích học ở khu K']
            },
            {
                label: 'Phòng học',
                detail: 'Mã phòng, có thể kèm khu: "A212", "V.A201"',
                examples: ['muốn học phòng A212']
            }
        ]
    },
    {
        key: 'shape',
        title: 'Hình dạng lịch',
        icon: LayoutOutlined,
        items: [
            {
                label: 'Số môn mỗi ngày / mỗi buổi',
                detail: 'Tối thiểu, tối đa hoặc cả hai',
                examples: ['tối đa 2 môn mỗi ngày', 'mỗi buổi chỉ 1 môn']
            },
            {
                label: 'Số tiết mỗi ngày',
                detail: 'Tổng số tiết trong một ngày có học',
                examples: ['mỗi ngày không quá 6 tiết']
            },
            {
                label: 'Tiết trống giữa hai lớp',
                detail: 'Khoảng nghỉ giữa hai lớp liền nhau trong ngày',
                examples: ['nghỉ ít nhất 1 tiết giữa các môn', 'tránh khoảng trống giữa các tiết học']
            },
            {
                label: 'Học liên tục',
                detail: 'Chỉ giới hạn tối đa',
                examples: ['không học quá 4 tiết liền']
            },
            {
                label: 'Số ngày đi học',
                detail: '"Dồn lịch" = ít ngày nhất, "trải đều" = mỗi ngày ít môn',
                examples: ['chỉ lên trường 3 ngày', 'dồn lịch vào ít ngày nhất', 'trải đều lịch trong tuần']
            }
        ]
    },
    {
        key: 'relation',
        title: 'Quan hệ giữa các môn',
        icon: LinkOutlined,
        items: [
            {
                label: 'Học cùng ngày / khác ngày',
                detail: 'Nêu tên 2–4 môn đã chọn',
                examples: ['Toán rời rạc và Lập trình Java học cùng một ngày', 'Mạng máy tính và Học máy đừng học chung một ngày']
            },
            {
                label: 'Môn trước, môn sau',
                detail: 'Thứ tự trong cùng một ngày',
                examples: ['trong cùng một ngày, học Cấu trúc dữ liệu trước Lập trình Java']
            }
        ]
    }
]

// Mức độ (level) theo từ khoá; nhãn và màu lấy từ LEVEL_META
export const LEVEL_KEYWORDS = [
    { level: 'must', keywords: '"chỉ", "phải", "bắt buộc", "tuyệt đối", "không thể"', example: 'chỉ học buổi sáng' },
    { level: 'high', keywords: '"rất muốn", "rất cần", "ưu tiên hàng đầu"', example: 'rất muốn nghỉ thứ 7' },
    { level: 'normal', keywords: '"thích", "muốn", "ưu tiên", "nếu được"', example: 'thích học buổi chiều' }
]

export const WRITING_TIPS = [
    {
        title: 'Áp dụng cho một môn, một ngày',
        text: 'Nêu tên môn hoặc thứ trước yêu cầu.',
        example: 'môn Lập trình Java muốn học buổi sáng'
    },
    {
        title: 'Quy tắc chung và ngoại lệ',
        text: 'Dùng "riêng", "trừ": phần hẹp hơn được ưu tiên.',
        example: 'thích học buổi sáng, riêng thứ 2 muốn học buổi chiều'
    },
    {
        title: 'Gộp nhiều điều kiện trong một ý',
        text: 'Các điều kiện trong cùng một ý phải đúng cùng lúc.',
        example: 'muốn học sáng thứ 6 với thầy Sơn'
    },
    {
        title: 'Mỗi ý một vế',
        text: 'Ngăn các ý bằng dấu phẩy hoặc dấu chấm. Lý do ("vì đi làm thêm") được bỏ qua.',
        example: 'không học thứ 7, tối đa 2 môn mỗi ngày'
    }
]

// Ý model chép vào `unsupported` (llm-guide 2.1, 2.2, 5.7, 6.C)
export const UNSUPPORTED_ITEMS = [
    {
        label: 'Học cùng bạn',
        example: 'muốn học cùng lớp với bạn Nam',
        reason: 'Hệ thống không có dữ liệu về bạn học của bạn.'
    },
    {
        label: 'Học online / trực tuyến',
        example: 'muốn học online',
        reason: 'Dữ liệu lớp không ghi hình thức học.'
    },
    {
        label: 'Buổi tối',
        example: 'thích học buổi tối',
        reason: 'Lịch chỉ có tiết 1–10 (7:30–17:50), không có buổi tối.'
    },
    {
        label: 'Cơ sở vật chất của phòng',
        example: 'phòng học có máy lạnh, wifi ổn định',
        reason: 'Không có dữ liệu thiết bị của phòng; chỉ chọn được theo mã phòng hoặc khu.'
    },
    {
        label: 'Số tín chỉ',
        example: 'tổng tín chỉ không quá 18',
        reason: 'Danh sách môn do bạn chọn; hệ thống chỉ xếp lớp, không chọn môn.'
    },
    {
        label: 'Lịch thi',
        example: 'không thi hai môn cùng ngày',
        reason: 'Chưa có dữ liệu lịch thi.'
    },
    {
        label: 'Nội dung, chương trình môn học',
        example: 'môn học có nhiều bài thực hành',
        reason: 'Đánh giá chỉ dùng được cho giảng viên, không cho môn học.'
    },
    {
        label: 'Nhóm môn chung chung hoặc hơn 4 môn',
        example: 'các môn chuyên ngành học cùng một ngày',
        reason: 'Quan hệ giữa các môn cần nêu tên cụ thể từ 2 đến 4 môn.'
    }
]

// Hệ thống luôn đảm bảo, không cần ghi trong yêu cầu
export const ALWAYS_APPLIED = [
    'Không trùng lịch giữa các lớp',
    'Mỗi môn đã chọn được xếp một lớp'
]

// Lý do server trả cho ý do model chép vào `unsupported` (normalize.LLM_UNSUPPORTED_REASON)
export const LLM_UNSUPPORTED_REASON = 'LLM không ánh xạ được'

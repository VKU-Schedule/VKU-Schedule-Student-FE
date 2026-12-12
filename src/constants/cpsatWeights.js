// Trọng số của CP-SAT (Scheduling Service, app/scheduling/vocab.py, json_v2 design.md mục 6.5).
// Chép tay từ vocab.py như constraintCatalog.js: backend đổi trọng số cơ sở thì sửa ở đây.
// Mỗi nhóm gồm các khoá có cùng trọng số mặc định; job gửi `weights` = {khoá: 1–10}, chỉ các khoá khác mặc định.

import {
    BarChartOutlined,
    CalendarOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    FieldTimeOutlined,
    GlobalOutlined,
    HourglassOutlined,
    LinkOutlined,
    PauseCircleOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons'

// icon: component của @ant-design/icons (không dùng emoji)
export const MIN_WEIGHT = 1
export const MAX_WEIGHT = 10

export const WEIGHT_GROUPS = [
    {
        key: 'teacher', label: 'Giảng viên', icon: UserOutlined, default: 4,
        keys: ['teacher', 'review'],
        description: 'Thích / tránh giảng viên, kể cả theo đánh giá của sinh viên'
    },
    {
        key: 'class_group', label: 'Nhóm lớp', icon: TeamOutlined, default: 4,
        keys: ['class_group'],
        description: 'Muốn vào đúng nhóm lớp (vd. "nhóm 2")'
    },
    {
        key: 'day', label: 'Ngày học', icon: CalendarOutlined, default: 3,
        keys: ['day'],
        description: 'Học / tránh thứ nào trong tuần'
    },
    {
        key: 'time', label: 'Giờ vào / tan học', icon: ClockCircleOutlined, default: 3,
        keys: ['start_period', 'end_period', 'start_time', 'end_time'],
        description: 'Bắt đầu từ tiết / giờ nào, kết thúc trước tiết / giờ nào'
    },
    {
        key: 'relation', label: 'Quan hệ giữa các môn', icon: LinkOutlined, default: 3,
        keys: ['relation'],
        description: 'Hai môn cùng ngày, khác ngày, môn này học trước môn kia'
    },
    {
        key: 'session', label: 'Buổi & tiết học', icon: FieldTimeOutlined, default: 2,
        keys: ['session', 'periods'],
        description: 'Học buổi sáng / chiều, các tiết cụ thể'
    },
    {
        key: 'language', label: 'Ngôn ngữ', icon: GlobalOutlined, default: 2,
        keys: ['language'],
        description: 'Lớp dạy bằng tiếng Việt / tiếng Anh'
    },
    {
        key: 'density', label: 'Mật độ lịch', icon: BarChartOutlined, default: 2,
        keys: ['subjects_per_day', 'subjects_per_session', 'periods_per_day', 'study_days'],
        description: 'Số môn mỗi ngày / buổi, số tiết mỗi ngày, số ngày đi học'
    },
    {
        key: 'gap', label: 'Khoảng nghỉ & học liên tục', icon: PauseCircleOutlined, default: 1,
        keys: ['gap_periods', 'consecutive_periods'],
        description: 'Tiết trống giữa hai lớp, số tiết học liền không nghỉ'
    },
    {
        key: 'place', label: 'Khu & phòng học', icon: EnvironmentOutlined, default: 1,
        keys: ['area', 'room'],
        description: 'Khu học (K, V), phòng cụ thể'
    },
    {
        key: 'duration', label: 'Thời lượng buổi học', icon: HourglassOutlined, default: 1,
        keys: ['duration'],
        description: 'Số tiết của một buổi học'
    }
]

export const DEFAULT_GROUP_WEIGHTS = Object.fromEntries(WEIGHT_GROUPS.map(group => [group.key, group.default]))

// {nhóm: giá trị} -> {khoá CP-SAT: giá trị} chỉ gồm nhóm khác mặc định; không có thì undefined (không gửi)
export const toWeightOverrides = (groupValues) => {
    const overrides = {}
    for (const group of WEIGHT_GROUPS) {
        const value = groupValues?.[group.key]
        if (value == null || value === group.default) continue
        for (const key of group.keys) overrides[key] = value
    }
    return Object.keys(overrides).length ? overrides : undefined
}

// {khoá CP-SAT: giá trị} (job.weights) -> {nhóm: giá trị} cho thanh trượt; ngược với toWeightOverrides.
// Mỗi nhóm lấy giá trị của khoá đầu tiên có trong weights, không có thì giá trị mặc định của nhóm.
export const fromWeightOverrides = (weights) => Object.fromEntries(WEIGHT_GROUPS.map((group) => {
    const key = weights && typeof weights === 'object' ? group.keys.find((k) => weights[k] != null) : undefined
    return [group.key, key ? weights[key] : group.default]
}))

// {khoá CP-SAT: giá trị} (từ job) -> [{label, value, default}] theo nhóm, để hiển thị
export const describeWeightOverrides = (weights) => {
    if (!weights || typeof weights !== 'object') return []
    return WEIGHT_GROUPS
        .filter(group => group.keys.some(key => weights[key] != null))
        .map(group => ({
            label: group.label,
            value: weights[group.keys.find(key => weights[key] != null)],
            default: group.default
        }))
}

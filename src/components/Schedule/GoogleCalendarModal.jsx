import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Checkbox, DatePicker, InputNumber, Modal, Progress, Result, Space, message } from 'antd'
import { CalendarOutlined, DownloadOutlined, GoogleOutlined } from '@ant-design/icons'
import { hasGrantedAllScopesGoogle, useGoogleLogin } from '@react-oauth/google'
import dayjs from 'dayjs'
import { useAuth } from '../../contexts/AuthContext'
import { buildCalendarEvents, buildIcs, DEFAULT_WEEKS, icsFileName } from '../../utils/googleCalendar'
import {
    CALENDAR_SCOPE,
    calendarWeekUrl,
    createCalendar,
    deleteCalendar,
    insertEvents
} from '../../services/googleCalendarService'
import { formatCourseName } from '../../utils/courseUtils'

// Access token Google chỉ giữ trong bộ nhớ, dùng lại trong phiên cho tới khi hết hạn
let cachedToken = null

// Lịch Google đã tạo cho một bộ lịch đã lưu, để lần sau thay thế thay vì tạo trùng
const storageKey = (userId, scheduleId) => `gcal:${userId}:${scheduleId}`
const readStoredCalendar = (userId, scheduleId) => {
    if (!userId || !scheduleId) return null
    try {
        return JSON.parse(localStorage.getItem(storageKey(userId, scheduleId)))
    } catch {
        return null
    }
}

const nextMonday = () => {
    const today = dayjs()
    return today.add(((8 - today.day()) % 7) || 7, 'day')
}

const displayDate = (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '')

/**
 * Thêm các lớp của một bộ lịch vào Google Calendar (một lịch riêng "VKU · <học kỳ>"), hoặc tải file .ics.
 * scheduleId (tuỳ chọn): id bộ lịch đã lưu, để nhớ lịch Google đã tạo và thay thế ở lần sau.
 */
const GoogleCalendarModal = ({ visible, onClose, classes, calendarName, scheduleId }) => {
    const { user } = useAuth()
    const [startDate, setStartDate] = useState(nextMonday)
    const [weeks, setWeeks] = useState(DEFAULT_WEEKS)
    const [replaceOld, setReplaceOld] = useState(true)
    const [status, setStatus] = useState('form') // form | working | done
    const [progress, setProgress] = useState({ done: 0, total: 0 })
    const [error, setError] = useState(null)
    const [result, setResult] = useState(null)
    const runningRef = useRef(false)

    const name = calendarName || 'VKU · Lịch học'
    const stored = readStoredCalendar(user?.id, scheduleId)

    useEffect(() => {
        if (visible) {
            setStatus('form')
            setError(null)
            setResult(null)
            setProgress({ done: 0, total: 0 })
            setReplaceOld(true)
            if (stored?.startDate) setStartDate(dayjs(stored.startDate))
            if (stored?.weeks) setWeeks(stored.weeks)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible])

    const plan = useMemo(
        () => buildCalendarEvents(classes || [], { startDate: (startDate || nextMonday()).format('YYYY-MM-DD'), weeks: weeks || DEFAULT_WEEKS }),
        [classes, startDate, weeks]
    )

    const addToCalendar = async (token) => {
        if (runningRef.current) return
        runningRef.current = true
        setStatus('working')
        setError(null)
        setProgress({ done: 0, total: plan.events.length })
        try {
            if (stored?.calendarId && replaceOld) {
                await deleteCalendar(token, stored.calendarId)
            }
            const calendar = await createCalendar(token, name)
            if (user?.id && scheduleId) {
                localStorage.setItem(storageKey(user.id, scheduleId), JSON.stringify({
                    calendarId: calendar.id,
                    startDate: startDate.format('YYYY-MM-DD'),
                    weeks
                }))
            }
            await insertEvents(token, calendar.id, plan.events, (done, total) => setProgress({ done, total }))
            setResult({ url: calendarWeekUrl(plan.firstDate), count: plan.events.length })
            setStatus('done')
        } catch (err) {
            if (err.status === 401) cachedToken = null
            setError(err.message || 'Không thể thêm vào Google Calendar')
            setStatus('form')
        } finally {
            runningRef.current = false
        }
    }

    const googleLogin = useGoogleLogin({
        flow: 'implicit',
        scope: CALENDAR_SCOPE,
        hint: user?.email,
        onSuccess: (tokenResponse) => {
            if (!hasGrantedAllScopesGoogle(tokenResponse, CALENDAR_SCOPE)) {
                setError('Bạn chưa cấp quyền quản lý lịch cho ứng dụng, vui lòng thử lại và chọn cho phép')
                return
            }
            cachedToken = {
                token: tokenResponse.access_token,
                expiresAt: Date.now() + (Number(tokenResponse.expires_in) - 60) * 1000
            }
            addToCalendar(tokenResponse.access_token)
        },
        onError: (err) => setError(err?.error_description || 'Đăng nhập Google không thành công'),
        onNonOAuthError: (err) => {
            if (err?.type === 'popup_closed') return
            setError(err?.type === 'popup_failed_to_open'
                ? 'Trình duyệt đã chặn cửa sổ đăng nhập Google, hãy cho phép popup rồi thử lại'
                : 'Đăng nhập Google không thành công')
        }
    })

    const handleAdd = () => {
        if (!startDate) {
            message.warning('Vui lòng chọn ngày bắt đầu học kỳ')
            return
        }
        if (plan.events.length === 0) {
            message.warning('Bộ lịch không có lớp nào có thứ và tiết để thêm')
            return
        }
        if (cachedToken && cachedToken.expiresAt > Date.now()) {
            addToCalendar(cachedToken.token)
        } else {
            googleLogin()
        }
    }

    const handleDownload = () => {
        if (plan.events.length === 0) {
            message.warning('Bộ lịch không có lớp nào có thứ và tiết để thêm')
            return
        }
        const blob = new Blob([buildIcs(plan.events, name)], { type: 'text/calendar;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = icsFileName(name)
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    const working = status === 'working'
    const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0

    const footer = status === 'done'
        ? [
            <Button key="close" onClick={onClose}>Đóng</Button>,
            <Button key="open" type="primary" icon={<CalendarOutlined />} href={result?.url} target="_blank" rel="noopener noreferrer">
                Mở Google Calendar
            </Button>
        ]
        : [
            <Button key="ics" icon={<DownloadOutlined />} onClick={handleDownload} disabled={working}>
                Tải file .ics
            </Button>,
            <Button key="add" type="primary" icon={<GoogleOutlined />} onClick={handleAdd} loading={working}>
                Thêm vào Google Calendar
            </Button>
        ]

    return (
        <Modal
            title={<Space><GoogleOutlined /> Thêm vào Google Calendar</Space>}
            open={visible}
            onCancel={working ? undefined : onClose}
            closable={!working}
            maskClosable={!working}
            footer={footer}
            width={520}
            destroyOnHidden
        >
            {status === 'done' ? (
                <Result
                    status="success"
                    title="Đã thêm vào Google Calendar"
                    subTitle={`${result?.count} chuỗi buổi học lặp hàng tuần đã nằm trong lịch "${name}".`}
                />
            ) : (
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <div style={{ color: '#666', fontSize: 14 }}>
                        Lịch đã lưu chỉ có thứ và tiết, hãy chọn tuần học đầu tiên của học kỳ.
                        Các buổi được thêm vào một lịch riêng <b>{name}</b> trong Google Calendar của bạn.
                    </div>

                    <Space size="large" wrap>
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                                Ngày bắt đầu học kỳ <span style={{ color: 'red' }}>*</span>
                            </label>
                            <DatePicker
                                value={startDate}
                                onChange={setStartDate}
                                format="DD/MM/YYYY"
                                allowClear={false}
                                disabled={working}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Số tuần học</label>
                            <InputNumber min={1} max={30} value={weeks} onChange={setWeeks} disabled={working} suffix="tuần" />
                        </div>
                    </Space>

                    {plan.events.length > 0 ? (
                        <Alert
                            type="info"
                            showIcon
                            message={`${plan.events.length} chuỗi buổi học lặp hàng tuần, từ ${displayDate(plan.firstDate)} đến ${displayDate(plan.lastDate)}`}
                            description="Giờ học theo khung tiết của VKU: tiết 1 bắt đầu 7:30, tiết 6 bắt đầu 13:00, mỗi tiết 50 phút."
                        />
                    ) : (
                        <Alert type="warning" showIcon message="Không có lớp nào có thứ và tiết để thêm vào lịch" />
                    )}

                    {plan.skipped.length > 0 && (
                        <Alert
                            type="warning"
                            showIcon
                            message={`${plan.skipped.length} lớp chưa có thứ / tiết nên không được thêm`}
                            description={plan.skipped.map((row) => formatCourseName(row.courseName, row.subtopic)).join(', ')}
                        />
                    )}

                    {stored?.calendarId && (
                        <Checkbox checked={replaceOld} onChange={(e) => setReplaceOld(e.target.checked)} disabled={working}>
                            Thay thế lịch đã thêm trước đó cho bộ lịch này (xoá lịch cũ trên Google Calendar)
                        </Checkbox>
                    )}

                    {working && (
                        <Progress percent={percent} format={() => `${progress.done}/${progress.total}`} />
                    )}

                    {error && <Alert type="error" showIcon message={error} />}

                    <div style={{ color: '#888', fontSize: 12 }}>
                        Không muốn cấp quyền? Tải file .ics rồi nhập vào Google Calendar (Cài đặt → Nhập và xuất → Nhập).
                    </div>
                </Space>
            )}
        </Modal>
    )
}

export default GoogleCalendarModal

import { CALENDAR_TIME_ZONE, toGoogleEvent } from '../utils/googleCalendar'

// Gọi thẳng Google Calendar API từ trình duyệt bằng access token của Google (không qua API Gateway).
// Scope calendar.app.created: chỉ tạo / sửa / xoá được các lịch do ứng dụng này tạo.

export const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created'
const API = 'https://www.googleapis.com/calendar/v3'
const CONCURRENCY = 4

export class GoogleCalendarError extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

const friendlyMessage = (status, reason, fallback) => {
    if (status === 401) return 'Phiên đăng nhập Google đã hết hạn, vui lòng thử lại'
    if (status === 403 && reason === 'accessNotConfigured') {
        return 'Google Calendar API chưa được bật cho ứng dụng này, vui lòng báo quản trị viên'
    }
    if (status === 403 && (reason === 'insufficientPermissions' || reason === 'ACCESS_TOKEN_SCOPE_INSUFFICIENT')) {
        return 'Bạn chưa cấp quyền quản lý lịch cho ứng dụng, vui lòng thử lại và chọn cho phép'
    }
    if (status === 403 || status === 429) return 'Google Calendar đang giới hạn số yêu cầu, vui lòng thử lại sau ít phút'
    return fallback || `Google Calendar trả lỗi ${status}`
}

const isRateLimited = (status, reason) =>
    status === 429 || (status === 403 && ['rateLimitExceeded', 'userRateLimitExceeded'].includes(reason))

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const request = async (token, path, { method = 'GET', body } = {}, retries = 2) => {
    let response
    try {
        response = await fetch(`${API}${path}`, {
            method,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(body && { 'Content-Type': 'application/json' })
            },
            body: body ? JSON.stringify(body) : undefined
        })
    } catch {
        throw new GoogleCalendarError('Không kết nối được tới Google Calendar, vui lòng kiểm tra mạng', 0)
    }
    if (response.ok) return response.status === 204 ? null : response.json()

    const data = await response.json().catch(() => null)
    const reason = data?.error?.errors?.[0]?.reason || data?.error?.details?.[0]?.reason
    if (retries > 0 && isRateLimited(response.status, reason)) {
        await sleep(1000 * (3 - retries))
        return request(token, path, { method, body }, retries - 1)
    }
    throw new GoogleCalendarError(friendlyMessage(response.status, reason, data?.error?.message), response.status)
}

export const createCalendar = (token, summary) => request(token, '/calendars', {
    method: 'POST',
    body: { summary, timeZone: CALENDAR_TIME_ZONE, description: 'Lịch học tạo từ VKU Smart Scheduler' }
})

// Xoá lịch do ứng dụng tạo trước đó; lịch không còn (user đã tự xoá) thì bỏ qua
export const deleteCalendar = async (token, calendarId) => {
    try {
        await request(token, `/calendars/${encodeURIComponent(calendarId)}`, { method: 'DELETE' })
    } catch (error) {
        if (![404, 410].includes(error.status)) throw error
    }
}

// Thêm các sự kiện (từ buildCalendarEvents) vào lịch, chạy song song tối đa CONCURRENCY yêu cầu
export const insertEvents = async (token, calendarId, events, onProgress) => {
    let next = 0
    let done = 0
    const path = `/calendars/${encodeURIComponent(calendarId)}/events`
    const worker = async () => {
        while (next < events.length) {
            const event = events[next++]
            await request(token, path, { method: 'POST', body: toGoogleEvent(event) })
            done += 1
            onProgress?.(done, events.length)
        }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, events.length) }, worker))
}

// Mở Google Calendar ở tuần có buổi học đầu tiên
export const calendarWeekUrl = (date) => (date
    ? `https://calendar.google.com/calendar/r/week/${date.replace(/-/g, '/')}`
    : 'https://calendar.google.com/calendar/r')

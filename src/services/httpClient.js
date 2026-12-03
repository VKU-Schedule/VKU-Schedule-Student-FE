import axios from 'axios'

// Mọi API đi qua API Gateway (VKU-Schedule-API-Gateway).
// Đặt VITE_API_GATEWAY_URL= (rỗng) để dùng path tương đối qua proxy /api của Vite (npm run dev).
export const API_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL ?? 'http://localhost:8080'

// Timeout phía client đặt dài hơn timeout của gateway vài giây để luôn nhận 504 của gateway trước
export const GATEWAY_TIMEOUT_MS = 30000
export const IMPORT_TIMEOUT_MS = 120000
export const SCHEDULING_TIMEOUT_MS = 180000
const CLIENT_MARGIN_MS = 5000
export const clientTimeout = (gatewayTimeoutMs) => gatewayTimeoutMs + CLIENT_MARGIN_MS

// Tài khoản đăng nhập (kèm token JWT do User Service phát) lưu trong localStorage dưới khoá này
export const AUTH_STORAGE_KEY = 'user'
const LOGIN_PATHS = ['/api/auth/login']

/** Tài khoản đã lưu, hoặc null nếu chưa đăng nhập / token đã hết hạn / dữ liệu cũ chưa có token. */
export const getStoredAccount = () => {
  try {
    const account = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null')
    if (!account?.token) return null
    if (account.expiresAt && Date.parse(account.expiresAt) <= Date.now()) return null
    return account
  } catch {
    return null
  }
}

export const clearStoredAccount = () => localStorage.removeItem(AUTH_STORAGE_KEY)

const isLoginRequest = (config) => LOGIN_PATHS.some((path) => config?.url?.startsWith(path))

export const createClient = (options = {}) => {
  const client = axios.create({
    baseURL: API_GATEWAY_URL,
    headers: { 'Content-Type': 'application/json' },
    ...options
  })

  // Gateway kiểm JWT cho mọi route trừ đăng nhập
  client.interceptors.request.use((config) => {
    const token = getStoredAccount()?.token
    if (token && !isLoginRequest(config)) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  // 401 = token hết hạn / không hợp lệ (vd. User Service đổi khoá): đăng xuất và về trang đăng nhập
  client.interceptors.response.use(undefined, (error) => {
    if (error?.response?.status === 401 && !isLoginRequest(error.config)) {
      clearStoredAccount()
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  })

  return client
}

const STATUS_MESSAGES = {
  401: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
  403: 'Bạn không có quyền thực hiện thao tác này',
  404: 'Không tìm thấy API trên máy chủ',
  502: 'Dịch vụ phía sau đang không phản hồi, vui lòng thử lại sau',
  503: 'Dịch vụ đang tạm thời không khả dụng, vui lòng thử lại sau',
  504: 'Hệ thống phản hồi quá lâu, vui lòng thử lại sau'
}

// Body lỗi mặc định của Spring / API Gateway: {timestamp, path, status, error: "Gateway Timeout", requestId?}
const isDefaultErrorBody = (data) =>
  typeof data.status === 'number' && typeof data.path === 'string'

const messageFromBody = (data) => {
  if (typeof data === 'string') {
    const text = data.trim()
    return text && !text.startsWith('<') ? text : null // bỏ trang lỗi HTML
  }
  if (!data || typeof data !== 'object') return null
  if (typeof data.message === 'string' && data.message.trim()) return data.message
  if (!isDefaultErrorBody(data) && typeof data.error === 'string' && data.error.trim()) return data.error
  return null
}

/**
 * Câu báo lỗi đọc được cho một lỗi axios (hoặc Error của mock API).
 * Body lỗi có thể là chuỗi (User Service), object có message / error, hoặc body mặc định
 * của API Gateway khi backend lỗi / quá giờ (502, 503, 504) — không bao giờ trả về object.
 */
export const getErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') => {
  const response = error?.response
  if (!response) {
    if (error?.code === 'ECONNABORTED') return STATUS_MESSAGES[504]
    if (error?.request) return 'Không kết nối được tới máy chủ, vui lòng kiểm tra lại kết nối'
    return error?.message || fallback
  }
  const text = messageFromBody(response.data) || STATUS_MESSAGES[response.status] || fallback
  // Mã request giúp tra log trên các service (gateway gắn X-Request-Id vào mọi response)
  const requestId = response.headers?.['x-request-id']
  return response.status >= 500 && requestId ? `${text} (mã: ${requestId})` : text
}

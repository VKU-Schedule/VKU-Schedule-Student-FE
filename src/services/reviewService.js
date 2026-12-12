import { clientTimeout, createClient, GATEWAY_TIMEOUT_MS } from './httpClient'

const reviewApi = createClient({ timeout: clientTimeout(GATEWAY_TIMEOUT_MS) })

/**
 * Lấy danh sách review theo môn học và giảng viên (có phân trang)
 * @param {string} subject - Tên môn học
 * @param {string} lecture - Tên giảng viên
 * @param {number} page - Trang hiện tại (mặc định: 1)
 * @param {number} size - Số lượng mỗi trang (mặc định: 20)
 */
export const getReviews = (subject, lecture, page = 1, size = 20) => {
  const params = { page, size }
  if (subject) params.subject = subject
  if (lecture) params.lecture = lecture
  return reviewApi.get('/api/reviews', { params })
}

/**
 * Lấy tóm tắt AI của môn học
 * @param {string} subject - Tên môn học
 * @param {string} lecture - Tên giảng viên
 */
export const getSummary = (subject, lecture) => {
  return reviewApi.get('/api/reviews/summary', {
    params: { subject, lecture },
  })
}

/**
 * Đăng review mới
 * @param {string} text - Nội dung review
 * Cần ít nhất một trong hai: môn học hoặc giảng viên.
 * @param {string|null} subject - Tên môn học (tùy chọn)
 * @param {string|null} lecture - Tên giảng viên (tùy chọn)
 */
export const createReview = (text, subject, lecture) => {
  const body = { text }
  if (subject) body.subject = subject
  if (lecture) body.lecture = lecture
  return reviewApi.post('/api/reviews', body)
}

// ─── Filter data APIs ────────────────────────────────────────────────────────

/**
 * Lấy danh sách tất cả môn học đang có review trong hệ thống
 * @returns {Promise} mảng { subject, totalReviews }
 */
export const getAllSubjects = () => {
  return reviewApi.get('/api/subjects')
}

/**
 * Lấy danh sách giảng viên theo môn học cụ thể
 * @param {string} subject - Tên môn học
 * @returns {Promise} mảng { lecture, totalReviews }
 */
export const getLecturesBySubject = (subject) => {
  return reviewApi.get('/api/subjects/lectures', { params: { subject } })
}

/**
 * Lấy danh sách tất cả giảng viên đang có review trong hệ thống
 * @returns {Promise} mảng { lecture, totalReviews }
 */
export const getAllLectures = () => {
  return reviewApi.get('/api/lectures')
}

// ─── Stats & Insights APIs ───────────────────────────────────────────────────

/**
 * Lấy thống kê sentiment và aspect distribution
 * @param {string|null} subject - Tên môn học (tùy chọn)
 * @param {string|null} lecture - Tên giảng viên (tùy chọn)
 * @returns {Promise} { totalReviews, sentimentDistribution, aspectDistribution }
 */
export const getStats = (subject = null, lecture = null) => {
  const params = {}
  if (subject) params.subject = subject
  if (lecture) params.lecture = lecture
  return reviewApi.get('/api/reviews/stats', { params })
}

/**
 * Lấy phân tích insight từ AI (Groq)
 * @param {string|null} subject - Tên môn học (tùy chọn)
 * @param {string|null} lecture - Tên giảng viên (tùy chọn)
 * @returns {Promise} { insights, warnings }
 */
export const getInsights = (subject = null, lecture = null) => {
  const params = {}
  if (subject) params.subject = subject
  if (lecture) params.lecture = lecture
  return reviewApi.get('/api/reviews/insights', { params })
}

export default reviewApi

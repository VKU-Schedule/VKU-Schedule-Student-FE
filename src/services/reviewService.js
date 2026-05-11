import axios from 'axios'

const REVIEW_BE_URL = import.meta.env.VITE_REVIEW_BE_URL || 'http://localhost:8083'

const reviewApi = axios.create({
  baseURL: REVIEW_BE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

/**
 * Lấy danh sách review theo môn học và giảng viên (có phân trang)
 * @param {string} subject - Tên môn học
 * @param {string} lecture - Tên giảng viên
 * @param {number} page - Trang hiện tại (mặc định: 1)
 * @param {number} size - Số lượng mỗi trang (mặc định: 20)
 */
export const getReviews = (subject, lecture, page = 1, size = 20) => {
  return reviewApi.get('/api/reviews', {
    params: { subject, lecture, page, size },
  })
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
 * @param {string} subject - Tên môn học
 * @param {string} lecture - Tên giảng viên
 */
export const createReview = (text, subject, lecture) => {
  return reviewApi.post('/api/reviews', { text, subject, lecture })
}

export default reviewApi

import axios from 'axios'

// Đi qua API Gateway
const GUARDRAILS_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:8080'

const guardrailsApi = axios.create({
  baseURL: GUARDRAILS_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

/**
 * Kiểm duyệt nội dung review trước khi gửi
 * @param {string} text - Nội dung review cần kiểm duyệt
 * @returns {Promise} - { is_valid, severity, message, issues }
 */
export const validateReview = (text) => {
  return guardrailsApi.post('/api/validate-review', { text })
}

export default guardrailsApi

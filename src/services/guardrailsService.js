import { createClient } from './httpClient'

// Guardrail tự giới hạn 10 s khi gọi LLM, nên 15 s là đủ (gateway: 30 s)
const guardrailsApi = createClient({ timeout: 15000 })

/**
 * Kiểm duyệt nội dung review trước khi gửi
 * @param {string} text - Nội dung review cần kiểm duyệt
 * @returns {Promise} - { is_valid, severity, message, issues }
 */
export const validateReview = (text) => {
  return guardrailsApi.post('/api/validate-review', { text })
}

export default guardrailsApi

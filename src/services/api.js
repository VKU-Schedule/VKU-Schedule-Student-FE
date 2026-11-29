import axios from 'axios'
import { mockAuthAPI, mockStudentAPI, mockSearchAPI } from './mockApi'

// Mọi request đi qua API Gateway (VKU-Schedule-API-Gateway)
export const API_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:8080'
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const api = axios.create({
  baseURL: API_GATEWAY_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true // Important: Send cookies with requests
})

const searchApi = axios.create({
  baseURL: API_GATEWAY_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Xếp lịch: Guardrail -> model -> SA -> Scheduling Service (CP-SAT); model chạy CPU nên timeout dài
const schedulingApi = axios.create({
  baseURL: API_GATEWAY_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 180000
})

// Helper to switch between mock and real API
const useMockOrReal = (mockFn, realFn) => {
  return USE_MOCK ? mockFn : realFn
}

// Auth APIs
export const authAPI = {
  login: (credential) => useMockOrReal(
    () => mockAuthAPI.login(credential),
    () => api.post('/api/auth/login', { credential })
  )(),
  
  getCurrentUser: () => useMockOrReal(
    () => mockAuthAPI.getCurrentUser(),
    () => api.get('/api/auth/user')
  )()
}

// Student APIs
export const studentAPI = {
  // Get academic years
  getAcademicYears: () => useMockOrReal(
    () => mockStudentAPI.getAcademicYears(),
    () => api.get('/api/student/academic-years')
  )(),
  
  // Get semesters by academic year
  getSemesters: (academicYearId) => useMockOrReal(
    () => mockStudentAPI.getSemesters(academicYearId),
    () => api.get('/api/student/semesters', { params: { academicYearId } })
  )(),
  
  // Get cohorts by semester
  getCohorts: (semesterId) => useMockOrReal(
    () => mockStudentAPI.getCohorts(semesterId),
    () => api.get('/api/student/cohorts', { params: { semesterId } })
  )(),
  
  // Get classes by cohort
  getClasses: (cohortId) => useMockOrReal(
    () => mockStudentAPI.getClasses(cohortId),
    () => api.get('/api/student/classes', { params: { cohortId } })
  )(),
  
  // Get courses by class
  getCourses: (classId) => useMockOrReal(
    () => mockStudentAPI.getCourses(classId),
    () => api.get('/api/student/courses', { params: { classId } })
  )(),
  
  // Get schedules by course
  // - courseName: luôn có giá trị
  // - subtopic: có thể có hoặc null
  // Nếu query với cả 2 mà trả về rỗng → tự động fallback query lại chỉ với courseName (subtopic = null)
  // Returns: { data, wasFallback } — wasFallback=true nếu đã bỏ subtopic để query lại
  getSchedulesByCourse: async (courseName, subtopic) => {
    if (USE_MOCK) return mockStudentAPI.getSchedulesByCourse(courseName, subtopic)

    // Chuẩn hóa subtopic: null, undefined, '' đều coi là không có subtopic
    const normalizedSubtopic = (subtopic !== null && subtopic !== undefined && subtopic !== '') ? subtopic : null

    const response = await api.get('/api/student/schedules/by-course', {
      params: { courseName, ...(normalizedSubtopic !== null && { subtopic: normalizedSubtopic }) }
    })

    // Nếu có subtopic nhưng kết quả rỗng → fallback query lại chỉ với courseName
    if (normalizedSubtopic !== null && (!response.data || response.data.length === 0)) {
      console.log(`[getSchedulesByCourse] Không tìm thấy kết quả với subtopic="${normalizedSubtopic}", fallback về courseName only`)
      const fallback = await api.get('/api/student/schedules/by-course', { params: { courseName } })
      return { ...fallback, wasFallback: true }
    }

    return { ...response, wasFallback: false }
  },
  
  // Save schedule
  saveSchedule: (data) => useMockOrReal(
    () => mockStudentAPI.saveSchedule(data),
    () => api.post('/api/student/schedules/save', data)
  )(),
  
  // Get my schedules
  getMySchedules: (userId, semesterId) => useMockOrReal(
    () => mockStudentAPI.getMySchedules(userId, semesterId),
    () => api.get('/api/student/schedules/my-schedules', { 
      params: { userId, semesterId } 
    })
  )(),
  
  // Delete schedule
  deleteSchedule: (scheduleId) => useMockOrReal(
    () => mockStudentAPI.deleteSchedule(scheduleId),
    () => api.delete(`/api/student/schedules/${scheduleId}`)
  )(),

  // Update schedule
  updateSchedule: (scheduleId, data) => useMockOrReal(
    () => mockStudentAPI.saveSchedule(data),
    () => api.put(`/api/student/schedules/${scheduleId}`, data)
  )()
}

// Search API
export const searchAPI = {
  searchCourses: (query) => useMockOrReal(
    () => mockSearchAPI.searchCourses(query),
    () => searchApi.get('/api/courses/search', { params: { query } })
  )(),
  
  searchByName: (courseName) => useMockOrReal(
    () => mockSearchAPI.searchByName(courseName),
    () => searchApi.get('/api/courses/search/by-name', { params: { courseName } })
  )(),
  
  searchBySubtopic: (subtopic) => useMockOrReal(
    () => mockSearchAPI.searchBySubtopic(subtopic),
    () => searchApi.get('/api/courses/search/by-subtopic', { params: { subtopic } })
  )()
}

// Scheduling API (Text Processing Service)
export const schedulingAPI = {
  // Xếp lịch mới. courses: [{name, sub_topic?}], prompt: yêu cầu tiếng Việt
  schedule: (courses, prompt) => schedulingApi.post('/api/scheduling/schedule', { courses, prompt }),

  // Xếp lại lịch khi có lớp đăng ký thất bại.
  // body: {courses (tất cả môn), pinned: [{course, class_index}], prompt, preferences? (parsedPrompt đã lưu, khi prompt không đổi)}
  reschedule: (body) => schedulingApi.post('/api/scheduling/reschedule', body)
}

export default api

import { mockAuthAPI, mockStudentAPI, mockSearchAPI, mockSchedulingAPI } from './mockApi'
import { createClient } from './httpClient'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Xác thực bằng JWT trong header Authorization (createClient tự gắn), không dùng cookie
const api = createClient()

const searchApi = createClient()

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
  // Môn học + giảng viên theo thời khoá biểu, cho form viết đánh giá: [{ courseName, instructors: [] }]
  getReviewTargets: () => useMockOrReal(
    () => mockStudentAPI.getReviewTargets(),
    () => api.get('/api/student/review-targets')
  )(),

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
  
  // Get my schedules (User Service lấy sinh viên từ token, không từ userId)
  getMySchedules: (userId, semesterId) => useMockOrReal(
    () => mockStudentAPI.getMySchedules(userId, semesterId),
    () => api.get('/api/student/schedules/my-schedules', {
      params: { semesterId }
    })
  )(),
  
  // Delete schedule
  deleteSchedule: (scheduleId) => useMockOrReal(
    () => mockStudentAPI.deleteSchedule(scheduleId),
    () => api.delete(`/api/student/schedules/${scheduleId}`)
  )(),

  // Update schedule
  updateSchedule: (scheduleId, data) => useMockOrReal(
    () => mockStudentAPI.updateSchedule(scheduleId, data),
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

// Scheduling API (Scheduling Service, chạy bất đồng bộ theo job).
// Gửi job rồi hỏi trạng thái mỗi vài giây (SchedulingJobsContext); mọi request là request ngắn (timeout 30 s).
export const schedulingAPI = {
  // body: {type: "schedule"|"reschedule", courses: [{name, sub_topic?}], prompt, pinned?, preferences?,
  //        use_reviews? (mặc định true; false = không gọi Review Service), weights? ({khoá CP-SAT: 1–10}, constants/cpsatWeights.js)}
  // -> 202 {id, type, status: "queued", position, created_at}
  submitJob: (body) => useMockOrReal(
    () => mockSchedulingAPI.submitJob(body),
    () => api.post('/api/scheduling/jobs', body)
  )(),

  // Job đầy đủ: trạng thái, bước, kết quả (result = response xếp lịch v2) hoặc lỗi
  getJob: (id) => useMockOrReal(
    () => mockSchedulingAPI.getJob(id),
    () => api.get(`/api/scheduling/jobs/${encodeURIComponent(id)}`)
  )(),

  // Các lần xếp lịch của sinh viên đang đăng nhập, mới nhất trước: {items, total, page, size}
  listJobs: ({ page = 0, size = 20 } = {}) => useMockOrReal(
    () => mockSchedulingAPI.listJobs({ page, size }),
    () => api.get('/api/scheduling/jobs', { params: { page, size } })
  )()
}

export default api

import {
  mockUser,
  mockAcademicYears,
  mockSemesters,
  mockCohorts,
  mockClasses,
  mockCourses,
  mockSchedules,
  mockSearchResults,
  mockUserSchedules,
  mockReviewTargets
} from './mockData'
import { createMockSchedulingAPI } from './mockScheduling'

// Simulate API delay
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms))

// Mock Auth APIs
export const mockAuthAPI = {
  login: async (credential) => {
    await delay()
    return { data: mockUser }
  },
  
  getCurrentUser: async () => {
    await delay()
    return { data: mockUser }
  }
}

// Mock Student APIs
export const mockStudentAPI = {
  getReviewTargets: async () => {
    await delay()
    return { data: mockReviewTargets }
  },

  getAcademicYears: async () => {
    await delay()
    return { data: mockAcademicYears }
  },
  
  getSemesters: async (academicYearId) => {
    await delay()
    return { data: mockSemesters }
  },
  
  getCohorts: async (semesterId) => {
    await delay()
    return { data: mockCohorts }
  },
  
  getClasses: async (cohortId) => {
    await delay()
    const cohort = mockCohorts.find(c => c.id === cohortId)
    if (!cohort) return { data: [] }
    
    const classes = mockClasses.filter(c => c.cohort.id === cohortId)
    return { data: classes }
  },
  
  getCourses: async (classId) => {
    await delay()
    const classEntity = mockClasses.find(c => c.id === classId)
    if (!classEntity) return { data: [] }
    
    const courses = mockCourses.filter(c => c.classEntity.id === classId)
    return { data: courses }
  },
  
  getSchedulesByCourse: async (courseName, subtopic) => {
    await delay()
    let schedules = mockSchedules.filter(s => 
      s.courseName.toLowerCase() === courseName.toLowerCase()
    )
    
    // Filter by subtopic if provided
    if (subtopic !== undefined && subtopic !== null && subtopic !== 'null') {
      schedules = schedules.filter(s => s.subtopic === subtopic)
    } else {
      schedules = schedules.filter(s => s.subtopic === null || s.subtopic === undefined)
    }
    
    return { data: schedules, wasFallback: false }
  },
  
  saveSchedule: async (data) => {
    await delay()
    const semester = mockSemesters.find(s => s.id === data.semesterId)
    const newSchedule = {
      id: Math.max(0, ...mockUserSchedules.map(s => s.id)) + 1,
      user: mockUser,
      semesterName: semester?.semesterName,
      academicYear: semester?.academicYear?.yearName,
      schedule: JSON.stringify(data.schedules),
      prompt: data.prompt || null,
      parsedPrompt: data.parsedPrompt ? JSON.stringify(data.parsedPrompt) : null,
      createdAt: new Date().toISOString()
    }
    mockUserSchedules.push(newSchedule)
    return { data: newSchedule }
  },

  updateSchedule: async (scheduleId, data) => {
    await delay()
    const existing = mockUserSchedules.find(s => s.id === scheduleId)
    if (!existing) {
      throw Object.assign(new Error('Schedule not found'), { response: { status: 404, data: 'Schedule not found' } })
    }
    Object.assign(existing, {
      schedule: JSON.stringify(data.schedules),
      prompt: data.prompt || null,
      parsedPrompt: data.parsedPrompt ? JSON.stringify(data.parsedPrompt) : null,
      createdAt: new Date().toISOString()
    })
    return { data: existing }
  },

  // Như User Service: chỉ lịch của sinh viên đang đăng nhập, lọc học kỳ theo tên
  getMySchedules: async (userId, semesterId) => {
    await delay()
    let schedules = [...mockUserSchedules]

    if (semesterId) {
      const semester = mockSemesters.find(s => s.id === semesterId)
      schedules = schedules.filter(s => s.semesterName === semester?.semesterName)
    }

    return { data: schedules }
  },

  deleteSchedule: async (scheduleId) => {
    await delay()
    const index = mockUserSchedules.findIndex(s => s.id === scheduleId)
    if (index > -1) {
      mockUserSchedules.splice(index, 1)
    }
    return { data: 'Schedule deleted successfully' }
  }
}

// Mock Search API
export const mockSearchAPI = {
  searchCourses: async (query) => {
    await delay()
    const results = mockSearchResults.filter(r =>
      r.searchText.toLowerCase().includes(query.toLowerCase())
    )
    return { data: results }
  },
  
  searchByName: async (courseName) => {
    await delay()
    const results = mockSearchResults.filter(r =>
      r.courseName.toLowerCase().includes(courseName.toLowerCase())
    )
    return { data: results }
  },
  
  searchBySubtopic: async (subtopic) => {
    await delay()
    const results = mockSearchResults.filter(r =>
      r.subtopic && r.subtopic.toLowerCase().includes(subtopic.toLowerCase())
    )
    return { data: results }
  }
}

// Mock xếp lịch bất đồng bộ (job): xem mockScheduling.js
export const mockSchedulingAPI = createMockSchedulingAPI(mockSchedules)

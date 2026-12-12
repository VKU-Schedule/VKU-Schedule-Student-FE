import { useState } from 'react'
import { message } from 'antd'
import { studentAPI } from '../services/api'
import { getErrorMessage } from '../services/httpClient'
import { useAuth } from '../contexts/AuthContext'
import { calendarNameFor } from '../utils/googleCalendar'

// Dòng lịch hiển thị -> ScheduleDTO của User Service
export const toScheduleDTOs = (rows) => rows.map((schedule) => ({
    courseName: schedule.courseName,
    classNumber: schedule.classNumber,
    language: schedule.language,
    major: schedule.major,
    classGroup: schedule.classGroup,
    subtopic: schedule.subtopic,
    instructor: schedule.instructor,
    dayOfWeek: schedule.dayOfWeek,
    periods: schedule.periods,
    location: schedule.location,
    roomNumber: schedule.roomNumber,
    weeks: schedule.weeks,
    capacity: schedule.capacity
}))

/**
 * Lưu một bộ lịch vào "Lịch của tôi" (chọn năm học / học kỳ trong SaveScheduleModal).
 * open({scheduleData, prompt, parsedPrompt}) mở modal; truyền modalProps cho <SaveScheduleModal />.
 * parsedPrompt: null = lịch xếp thủ công (không có yêu cầu).
 * onSaved() chạy sau khi lưu thành công; với "Lưu & thêm vào Google Calendar" thì chạy khi đóng modal Calendar.
 */
export const useSaveSchedule = ({ onSaved } = {}) => {
    const { user } = useAuth()
    const [visible, setVisible] = useState(false)
    const [saving, setSaving] = useState(false)
    const [pending, setPending] = useState(null)
    const [academicYears, setAcademicYears] = useState([])
    const [semesters, setSemesters] = useState([])
    const [selectedAcademicYear, setSelectedAcademicYear] = useState(null)
    const [selectedSemester, setSelectedSemester] = useState(null)
    const [calendar, setCalendar] = useState(null) // {classes, calendarName}: modal Google Calendar sau khi lưu

    const reset = () => {
        setVisible(false)
        setSelectedAcademicYear(null)
        setSelectedSemester(null)
    }

    const open = async (schedule) => {
        setPending(schedule)
        try {
            const response = await studentAPI.getAcademicYears()
            setAcademicYears(response.data)
            setVisible(true)
        } catch (error) {
            message.error('Không thể tải danh sách năm học')
        }
    }

    const handleAcademicYearChange = async (value) => {
        setSelectedAcademicYear(value)
        setSelectedSemester(null)
        setSemesters([])
        if (!value) return
        try {
            const response = await studentAPI.getSemesters(value)
            setSemesters(response.data)
        } catch (error) {
            message.error('Không thể tải danh sách học kỳ')
        }
    }

    const handleSave = async (withCalendar = false) => {
        if (!selectedSemester) {
            message.warning('Vui lòng chọn học kỳ')
            return
        }
        if (!user || !user.id) {
            message.error('Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại.')
            return
        }
        if (!pending) return

        setSaving(true)
        try {
            await studentAPI.saveSchedule({
                userId: user.id,
                semesterId: selectedSemester,
                schedules: toScheduleDTOs(pending.scheduleData || []),
                prompt: pending.prompt, // prompt gốc
                // parsed_prompt (JSON v2) để xếp lại sau này; null với lịch thủ công
                parsedPrompt: pending.parsedPrompt === null ? null : (pending.parsedPrompt || {})
            })
            message.success({ content: 'Đã lưu lịch học thành công!', duration: 3 })
            if (withCalendar) {
                const semesterName = semesters.find((s) => s.id === selectedSemester)?.semesterName
                const yearName = academicYears.find((y) => y.id === selectedAcademicYear)?.yearName
                setCalendar({ classes: pending.scheduleData || [], calendarName: calendarNameFor(semesterName, yearName) })
                reset()
                return
            }
            reset()
            onSaved?.()
        } catch (error) {
            message.error('Không thể lưu lịch học: ' + getErrorMessage(error))
        } finally {
            setSaving(false)
        }
    }

    return {
        open,
        saving,
        modalProps: {
            visible,
            onCancel: reset,
            onConfirm: handleSave,
            calendar: {
                visible: !!calendar,
                classes: calendar?.classes || [],
                calendarName: calendar?.calendarName,
                onClose: () => {
                    setCalendar(null)
                    onSaved?.()
                }
            },
            loading: saving,
            confirmedSchedules: pending?.scheduleData || [],
            academicYears,
            semesters,
            selectedAcademicYear,
            selectedSemester,
            onAcademicYearChange: handleAcademicYearChange,
            onSemesterChange: setSelectedSemester
        }
    }
}

import { useState, useEffect } from 'react'
import { Select, Spin, Alert } from 'antd'
import { studentAPI } from '../../services/api'
import { formatCourseName } from '../../utils/courseUtils'

const CourseSelector = ({ onCourseSelect, value }) => {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const [academicYears, setAcademicYears] = useState([])
    const [semesters, setSemesters] = useState([])
    const [cohorts, setCohorts] = useState([])
    const [classes, setClasses] = useState([])
    const [courses, setCourses] = useState([])

    const [selected, setSelected] = useState({
        academicYear: value?.academicYear || null,
        semester: value?.semester || null,
        cohort: value?.cohort || null,
        class: value?.class || null,
        course: value?.course || null
    })

    useEffect(() => {
        loadAcademicYears()
    }, [])

    const loadAcademicYears = async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await studentAPI.getAcademicYears()
            setAcademicYears(response.data)
        } catch (err) {
            setError('Không thể tải danh sách năm học')
        } finally {
            setLoading(false)
        }
    }

    const handleAcademicYearChange = async (value) => {
        const newSelected = {
            academicYear: value,
            semester: null,
            cohort: null,
            class: null,
            course: null
        }
        setSelected(newSelected)
        setSemesters([])
        setCohorts([])
        setClasses([])
        setCourses([])

        if (!value) return

        setLoading(true)
        try {
            const response = await studentAPI.getSemesters(value)
            setSemesters(response.data)
        } catch (err) {
            setError('Không thể tải danh sách học kỳ')
        } finally {
            setLoading(false)
        }
    }

    const handleSemesterChange = async (value) => {
        const newSelected = {
            ...selected,
            semester: value,
            cohort: null,
            class: null,
            course: null
        }
        setSelected(newSelected)
        setCohorts([])
        setClasses([])
        setCourses([])

        if (!value) return

        setLoading(true)
        try {
            const response = await studentAPI.getCohorts(value)
            setCohorts(response.data)
        } catch (err) {
            setError('Không thể tải danh sách khóa')
        } finally {
            setLoading(false)
        }
    }

    const handleCohortChange = async (value) => {
        const newSelected = {
            ...selected,
            cohort: value,
            class: null,
            course: null
        }
        setSelected(newSelected)
        setClasses([])
        setCourses([])

        if (!value) return

        setLoading(true)
        try {
            const response = await studentAPI.getClasses(value)
            setClasses(response.data)
        } catch (err) {
            setError('Không thể tải danh sách lớp')
        } finally {
            setLoading(false)
        }
    }

    const handleClassChange = async (value) => {
        const newSelected = {
            ...selected,
            class: value,
            course: null
        }
        setSelected(newSelected)
        setCourses([])

        if (!value) return

        setLoading(true)
        try {
            const response = await studentAPI.getCourses(value)
            setCourses(response.data)
        } catch (err) {
            setError('Không thể tải danh sách môn học')
        } finally {
            setLoading(false)
        }
    }

    const handleCourseChange = (value) => {
        const course = courses.find(c => c.id === value)
        const newSelected = { ...selected, course: value }
        setSelected(newSelected)

        if (onCourseSelect && course) {
            onCourseSelect(course)
        }
    }

    const fields = [
        {
            id: 'cs-year', label: 'Năm học', placeholder: 'Chọn năm học',
            value: selected.academicYear, onChange: handleAcademicYearChange,
            options: academicYears.map(y => ({ label: y.yearName, value: y.id }))
        },
        {
            id: 'cs-semester', label: 'Học kỳ', placeholder: 'Chọn học kỳ',
            value: selected.semester, onChange: handleSemesterChange, disabled: !selected.academicYear,
            options: semesters.map(s => ({ label: s.semesterName, value: s.id }))
        },
        {
            id: 'cs-cohort', label: 'Khoá', placeholder: 'Chọn khoá',
            value: selected.cohort, onChange: handleCohortChange, disabled: !selected.semester,
            options: cohorts.map(c => ({ label: c.cohortCode, value: c.id }))
        },
        {
            id: 'cs-class', label: 'Lớp sinh hoạt', placeholder: 'Chọn lớp',
            value: selected.class, onChange: handleClassChange, disabled: !selected.cohort,
            options: classes.map(c => ({ label: c.classCode, value: c.id }))
        },
        {
            id: 'cs-course', label: 'Môn học', placeholder: 'Chọn môn học', full: true,
            value: selected.course, onChange: handleCourseChange, disabled: !selected.class,
            options: courses.map(c => ({ label: formatCourseName(c.courseName, c.subtopic), value: c.id }))
        }
    ]

    return (
        <Spin spinning={loading}>
            {error && (
                <Alert message={error} type="error" closable onClose={() => setError(null)} style={{ marginBottom: 12 }} />
            )}
            <div className="cs-grid">
                {fields.map(({ id, label, full, ...props }) => (
                    <div key={id} className={full ? 'cs-field cs-field--full' : 'cs-field'}>
                        <label htmlFor={id} className="cs-field__label">{label}</label>
                        <Select
                            id={id}
                            style={{ width: '100%' }}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            {...props}
                        />
                    </div>
                ))}
            </div>
        </Spin>
    )
}

export default CourseSelector

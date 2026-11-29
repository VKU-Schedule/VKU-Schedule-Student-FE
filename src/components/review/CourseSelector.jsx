import { useState, useEffect } from 'react'
import { Select, Row, Col, Alert, Typography } from 'antd'
import { studentAPI } from '../../services/api'

const { Text } = Typography

/**
 * Component chọn môn học theo cấu trúc phân cấp: Cohort → Class → Course
 * Khi chọn xong môn học, emit { subject: courseName, lecture: subtopic } lên parent
 *
 * Props:
 *   semesterId  - ID học kỳ để lấy danh sách cohort (bắt buộc)
 *   onSelect    - callback(subject, lecture) khi sinh viên chọn xong môn học
 */
const CourseSelector = ({ semesterId, onSelect }) => {
    const [cohorts, setCohorts] = useState([])
    const [classes, setClasses] = useState([])
    const [courses, setCourses] = useState([])

    const [selectedCohort, setSelectedCohort] = useState(null)
    const [selectedClass, setSelectedClass] = useState(null)
    const [selectedCourse, setSelectedCourse] = useState(null)

    const [loadingCohorts, setLoadingCohorts] = useState(false)
    const [loadingClasses, setLoadingClasses] = useState(false)
    const [loadingCourses, setLoadingCourses] = useState(false)

    const [error, setError] = useState(null)

    // Tải danh sách cohort khi semesterId thay đổi
    useEffect(() => {
        if (!semesterId) return

        setLoadingCohorts(true)
        setError(null)
        setCohorts([])
        setClasses([])
        setCourses([])
        setSelectedCohort(null)
        setSelectedClass(null)
        setSelectedCourse(null)

        studentAPI
            .getCohorts(semesterId)
            .then((res) => {
                const data = res.data?.data || res.data || []
                setCohorts(Array.isArray(data) ? data : [])
            })
            .catch(() => {
                setError('Không thể tải danh sách nhóm lớp. Vui lòng thử lại.')
            })
            .finally(() => setLoadingCohorts(false))
    }, [semesterId])

    // Khi chọn cohort → tải danh sách lớp
    const handleCohortChange = (cohortId) => {
        setSelectedCohort(cohortId)
        setSelectedClass(null)
        setSelectedCourse(null)
        setClasses([])
        setCourses([])
        setError(null)

        setLoadingClasses(true)
        studentAPI
            .getClasses(cohortId)
            .then((res) => {
                const data = res.data?.data || res.data || []
                setClasses(Array.isArray(data) ? data : [])
            })
            .catch(() => {
                setError('Không thể tải danh sách lớp. Vui lòng thử lại.')
            })
            .finally(() => setLoadingClasses(false))
    }

    // Khi chọn lớp → tải danh sách môn học
    const handleClassChange = (classId) => {
        setSelectedClass(classId)
        setSelectedCourse(null)
        setCourses([])
        setError(null)

        setLoadingCourses(true)
        studentAPI
            .getCourses(classId)
            .then((res) => {
                const data = res.data?.data || res.data || []
                setCourses(Array.isArray(data) ? data : [])
            })
            .catch(() => {
                setError('Không thể tải danh sách môn học. Vui lòng thử lại.')
            })
            .finally(() => setLoadingCourses(false))
    }

    // Khi chọn môn học → emit lên parent
    const handleCourseChange = (courseKey) => {
        setSelectedCourse(courseKey)
        const course = courses.find(
            (c) => `${c.courseName}__${c.subtopic}` === courseKey
        )
        if (course && onSelect) {
            onSelect(course.courseName, course.subtopic)
        }
    }

    const cohortOptions = cohorts.map((c) => ({
        value: c.id || c.cohortId,
        label: c.name || c.cohortName || c.id,
    }))

    const classOptions = classes.map((c) => ({
        value: c.id || c.classId,
        label: c.name || c.className || c.id,
    }))

    const courseOptions = courses.map((c) => ({
        value: `${c.courseName}__${c.subtopic}`,
        label: `${c.courseName} — ${c.subtopic}`,
    }))

    return (
        <div>
            {error && (
                <Alert
                    message={error}
                    type="error"
                    showIcon
                    closable
                    onClose={() => setError(null)}
                    style={{ marginBottom: 16 }}
                />
            )}

            <Row gutter={[16, 16]}>
                {/* Dropdown 1: Nhóm lớp (Cohort) */}
                <Col xs={24} sm={8}>
                    <div>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>
                            Nhóm lớp
                        </Text>
                        <Select
                            placeholder="Chọn nhóm lớp"
                            style={{ width: '100%' }}
                            options={cohortOptions}
                            value={selectedCohort}
                            onChange={handleCohortChange}
                            loading={loadingCohorts}
                            disabled={!semesterId || loadingCohorts}
                            allowClear
                            showSearch
                            filterOption={(input, option) =>
                                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                            }
                        />
                    </div>
                </Col>

                {/* Dropdown 2: Lớp */}
                <Col xs={24} sm={8}>
                    <div>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>
                            Lớp
                        </Text>
                        <Select
                            placeholder="Chọn lớp"
                            style={{ width: '100%' }}
                            options={classOptions}
                            value={selectedClass}
                            onChange={handleClassChange}
                            loading={loadingClasses}
                            disabled={!selectedCohort || loadingClasses}
                            allowClear
                            showSearch
                            filterOption={(input, option) =>
                                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                            }
                        />
                    </div>
                </Col>

                {/* Dropdown 3: Môn học */}
                <Col xs={24} sm={8}>
                    <div>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>
                            Môn học — Giảng viên
                        </Text>
                        <Select
                            placeholder="Chọn môn học"
                            style={{ width: '100%' }}
                            options={courseOptions}
                            value={selectedCourse}
                            onChange={handleCourseChange}
                            loading={loadingCourses}
                            disabled={!selectedClass || loadingCourses}
                            allowClear
                            showSearch
                            filterOption={(input, option) =>
                                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                            }
                        />
                    </div>
                </Col>
            </Row>
        </div>
    )
}

export default CourseSelector

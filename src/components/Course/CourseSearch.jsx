import { useEffect, useRef, useState } from 'react'
import { Input, Button, Empty, Spin } from 'antd'
import { SearchOutlined, PlusOutlined } from '@ant-design/icons'
import { searchAPI } from '../../services/api'

const { Search } = Input

const hasValue = (v) => v !== undefined && v !== null && v !== ''

// Search Service trả {id, courseName, subtopic, searchText}; id ổn định theo courseName|subtopic
const courseKey = (course) => course.id ?? `${course.courseName}|${course.subtopic ?? ''}`

// Chờ người dùng ngừng gõ bấy nhiêu ms rồi mới gọi API
const SEARCH_DEBOUNCE_MS = 300

const CourseSearch = ({ onCourseSelect }) => {
    const [query, setQuery] = useState('')
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState([])
    const [searched, setSearched] = useState(false)
    const requestSeq = useRef(0) // chỉ nhận kết quả của lần gọi mới nhất

    const runSearch = async (value) => {
        const seq = ++requestSeq.current
        if (!value.trim()) {
            setResults([])
            setSearched(false)
            setLoading(false)
            return
        }

        setLoading(true)
        try {
            const response = await searchAPI.searchCourses(value.trim())
            if (seq !== requestSeq.current) return
            setResults(response.data)
        } catch (error) {
            if (seq !== requestSeq.current) return
            setResults([])
        } finally {
            if (seq === requestSeq.current) {
                setSearched(true)
                setLoading(false)
            }
        }
    }

    // Tìm realtime khi gõ (debounce); xoá hết ô tìm thì xoá kết quả ngay
    useEffect(() => {
        if (!query.trim()) {
            runSearch('')
            return undefined
        }
        const timer = setTimeout(() => runSearch(query), SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [query])

    const handleSelectCourse = (course) => {
        if (onCourseSelect) {
            onCourseSelect({
                id: courseKey(course),
                courseName: course.courseName,
                subtopic: course.subtopic,
                theoryCredits: course.theoryCredits,
                practicalCredits: course.practicalCredits,
                totalCredits: course.totalCredits
            })
        }
    }

    return (
        <div>
            <Search
                placeholder="Nhập tên môn hoặc chủ đề, vd. lap trinh java"
                aria-label="Tìm môn học"
                allowClear
                enterButton={<SearchOutlined />}
                size="large"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onSearch={(value) => runSearch(value)}
                loading={loading}
            />

            <div style={{ marginTop: 12 }}>
                {loading && results.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40 }}>
                        <Spin size="large" />
                    </div>
                ) : searched && !loading && results.length === 0 ? (
                    <Empty description="Không tìm thấy môn học nào" />
                ) : results.length > 0 && (
                    <ul className="csr-list">
                        {results.map((course) => (
                            <li key={courseKey(course)} className="csr-item">
                                <div className="csr-item__main">
                                    {/* Tên môn hiện đầy đủ, xuống dòng thay vì cắt "..." */}
                                    <div className="csr-item__name">{course.courseName}</div>
                                    <div className="csr-item__meta">
                                        {course.subtopic && <span>Chủ đề: {course.subtopic}</span>}
                                        {hasValue(course.theoryCredits) && <span>LT {course.theoryCredits}</span>}
                                        {hasValue(course.practicalCredits) && <span>TH {course.practicalCredits}</span>}
                                        {hasValue(course.totalCredits) && <strong>{course.totalCredits} TC</strong>}
                                    </div>
                                </div>
                                <Button
                                    size="small"
                                    icon={<PlusOutlined />}
                                    onClick={() => handleSelectCourse(course)}
                                    aria-label={`Thêm môn ${course.courseName}`}
                                >
                                    Thêm
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}

export default CourseSearch

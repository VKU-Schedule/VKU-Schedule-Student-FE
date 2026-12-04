import { useState } from 'react'
import { Input, List, Card, Tag, Empty, Spin, Typography } from 'antd'
import { SearchOutlined, PlusCircleOutlined } from '@ant-design/icons'
import { searchAPI } from '../../services/api'

const { Search } = Input

const hasValue = (v) => v !== undefined && v !== null && v !== ''

// Search Service trả {id, courseName, subtopic, searchText}; id ổn định theo courseName|subtopic
const courseKey = (course) => course.id ?? `${course.courseName}|${course.subtopic ?? ''}`

const CourseSearch = ({ onCourseSelect }) => {
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState([])
    const [searched, setSearched] = useState(false)

    const handleSearch = async (value) => {
        if (!value.trim()) {
            setResults([])
            setSearched(false)
            return
        }

        setLoading(true)
        setSearched(true)
        try {
            const response = await searchAPI.searchCourses(value)
            setResults(response.data)
        } catch (error) {
            setResults([])
        } finally {
            setLoading(false)
        }
    }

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
                placeholder="Tìm kiếm môn học theo tên hoặc chủ đề..."
                allowClear
                enterButton={<SearchOutlined />}
                size="large"
                onSearch={handleSearch}
                loading={loading}
            />

            <div style={{ marginTop: 16 }}>
                {loading ? (
                    <div style={{ textAlign: 'center', padding: 40 }}>
                        <Spin size="large" />
                    </div>
                ) : searched && results.length === 0 ? (
                    <Empty description="Không tìm thấy môn học nào" />
                ) : (
                    <List
                        grid={{ gutter: 16, xs: 1, sm: 2, md: 2, lg: 3, xl: 3, xxl: 4 }}
                        dataSource={results}
                        rowKey={courseKey}
                        renderItem={(course) => (
                            <List.Item style={{ height: '100%' }}>
                                <Card
                                    hoverable
                                    onClick={() => handleSelectCourse(course)}
                                    style={{ height: '100%' }}
                                    styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', gap: 8, padding: 16 } }}
                                >
                                    {/* Tên môn hiện đầy đủ, xuống dòng thay vì cắt "..." */}
                                    <Typography.Text strong style={{ fontSize: 15, lineHeight: 1.4, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                                        {course.courseName}
                                    </Typography.Text>
                                    {course.subtopic && (
                                        <div>
                                            <Tag color="blue" style={{ whiteSpace: 'normal', overflowWrap: 'anywhere', marginInlineEnd: 0 }}>
                                                Chủ đề: {course.subtopic}
                                            </Tag>
                                        </div>
                                    )}
                                    {(hasValue(course.theoryCredits) || hasValue(course.practicalCredits)) && (
                                        <div>
                                            {hasValue(course.theoryCredits) && (
                                                <Tag>Lý thuyết: {course.theoryCredits} TC</Tag>
                                            )}
                                            {hasValue(course.practicalCredits) && (
                                                <Tag>Thực hành: {course.practicalCredits} TC</Tag>
                                            )}
                                        </div>
                                    )}
                                    {hasValue(course.totalCredits) && (
                                        <strong>Tổng: {course.totalCredits} tín chỉ</strong>
                                    )}
                                    <Typography.Text type="secondary" style={{ marginTop: 'auto', fontSize: 12 }}>
                                        <PlusCircleOutlined /> Nhấn để chọn môn
                                    </Typography.Text>
                                </Card>
                            </List.Item>
                        )}
                    />
                )}
            </div>
        </div>
    )
}

export default CourseSearch

import { useMemo, useState } from 'react'
import { Alert, Button, Col, Modal, Row, Tag, Tooltip } from 'antd'
import { CheckCircleFilled, CloseCircleFilled, QuestionCircleOutlined } from '@ant-design/icons'
import ConstraintGuide from './ConstraintGuide'
import { LLM_UNSUPPORTED_REASON } from '../../constants/constraintCatalog'
import { describeConstraint, describeSource, LEVEL_META } from '../../utils/schedulingJobs'
import { friendlyWarnings } from '../../utils/friendlyWarnings'
import './PromptAnalysis.css'

const reasonText = (reason) => (reason === LLM_UNSUPPORTED_REASON ? 'Hệ thống chưa hỗ trợ loại yêu cầu này' : reason)

// Ràng buộc đã áp dụng có đạt ở phương án đang chọn không (violations[].constraint_id = constraints[].id)
const StatusTag = ({ violation }) => {
    if (!violation) return <Tag color="green" className="pa-status">Đạt</Tag>
    return (
        <Tooltip title={`Mức vi phạm: ${violation.amount}`}>
            <Tag color={violation.hard ? 'red' : 'orange'} className="pa-status">Chưa đạt</Tag>
        </Tooltip>
    )
}

/**
 * Phân tích yêu cầu sau một lần xếp lịch.
 * analysis = {constraints, unsupported, warnings, infeasible} (scheduleAnalysis của response);
 * violations: của phương án đang chọn, có thì mỗi yêu cầu đã áp dụng có tag Đạt / Chưa đạt.
 */
const PromptAnalysis = ({ analysis, violations }) => {
    const [guideOpen, setGuideOpen] = useState(false)
    const byId = useMemo(
        () => new Map((violations || []).map((v) => [v.constraint_id, v])),
        [violations]
    )
    if (!analysis) return null
    const { constraints = [], unsupported = [], warnings = [], infeasible = [] } = analysis
    const notes = friendlyWarnings({ warnings, constraints, unsupported })
    const reasons = infeasible.map((i) => i.reason).filter(Boolean)

    return (
        <div className="pa">
            {reasons.length > 0 && (
                <Alert
                    type="error"
                    showIcon
                    message="Không thoả được hết ràng buộc bắt buộc"
                    description={<ul className="pa-list">{reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>}
                />
            )}

            <Row gutter={[12, 12]}>
                <Col xs={24} md={12}>
                    <section className="pa-box applied">
                        <div className="pa-title">
                            <CheckCircleFilled /> Đã áp dụng <span className="pa-count">{constraints.length}</span>
                        </div>
                        {constraints.length === 0 ? (
                            <div className="pa-empty">Không có yêu cầu nào được áp dụng; lịch chỉ đảm bảo không trùng.</div>
                        ) : (
                            <ul className="pa-rows">
                                {constraints.map((c) => {
                                    const level = LEVEL_META[c.level] || LEVEL_META.normal
                                    return (
                                        <li key={c.id} className="pa-row">
                                            <Tag color={level.color} className="pa-level">{level.label}</Tag>
                                            <span className="pa-text">{describeConstraint(c)}</span>
                                            {violations && <StatusTag violation={byId.get(c.id)} />}
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                    </section>
                </Col>
                <Col xs={24} md={12}>
                    <section className="pa-box unsupported">
                        <div className="pa-title">
                            <CloseCircleFilled /> Chưa hỗ trợ <span className="pa-count">{unsupported.length}</span>
                            <Button
                                type="link"
                                size="small"
                                icon={<QuestionCircleOutlined />}
                                className="pa-guide-link"
                                onClick={() => setGuideOpen(true)}
                            >
                                Hệ thống hiểu được những gì?
                            </Button>
                        </div>
                        {unsupported.length === 0 ? (
                            <div className="pa-empty">Mọi ý trong yêu cầu đều được hỗ trợ.</div>
                        ) : (
                            <ul className="pa-rows">
                                {unsupported.map((u, i) => (
                                    <li key={i} className="pa-row">
                                        <div>
                                            <div className="pa-quote">“{describeSource(u.source)}”</div>
                                            {u.reason && <div className="pa-reason">{reasonText(u.reason)}</div>}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </Col>
            </Row>

            {notes.length > 0 && (
                <Alert
                    type="info"
                    showIcon
                    message="Lưu ý"
                    description={<ul className="pa-list">{notes.map((note) => <li key={note}>{note}</li>)}</ul>}
                />
            )}

            <Modal
                open={guideOpen}
                onCancel={() => setGuideOpen(false)}
                footer={null}
                width={640}
                title={null}
            >
                <ConstraintGuide maxHeight={520} />
            </Modal>
        </div>
    )
}

export default PromptAnalysis

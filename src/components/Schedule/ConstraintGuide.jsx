import { Tabs, Tag, Tooltip } from 'antd'
import { QuestionCircleOutlined, CheckCircleFilled, CloseCircleFilled, SafetyCertificateFilled } from '@ant-design/icons'
import {
    ALWAYS_APPLIED,
    LEVEL_KEYWORDS,
    SUPPORTED_GROUPS,
    UNSUPPORTED_ITEMS,
    WRITING_TIPS
} from '../../constants/constraintCatalog'
import { LEVEL_META } from '../../utils/schedulingJobs'
import './ConstraintGuide.css'

const SUPPORTED_COUNT = SUPPORTED_GROUPS.reduce((sum, group) => sum + group.items.length, 0)

// Câu ví dụ: bấm để thêm vào ô yêu cầu (khi có onInsert), không thì chỉ để đọc
const Example = ({ text, onInsert }) => {
    if (!onInsert) return <span className="cg-example">“{text}”</span>
    return (
        <Tooltip title="Bấm để thêm vào yêu cầu">
            <button type="button" className="cg-example clickable" onClick={() => onInsert(text)}>
                + {text}
            </button>
        </Tooltip>
    )
}

const SupportedTab = ({ onInsert }) => (
    <div className="cg-groups">
        {SUPPORTED_GROUPS.map((group) => (
            <section key={group.key} className="cg-group">
                <div className="cg-group-title">
                    <group.icon aria-hidden="true" className="cg-group-icon" /> {group.title}
                </div>
                {group.items.map((item) => (
                    <div key={item.label} className="cg-item">
                        <div className="cg-item-label">
                            <CheckCircleFilled className="cg-ok" /> {item.label}
                        </div>
                        <div className="cg-item-detail">{item.detail}</div>
                        <div className="cg-examples">
                            {item.examples.map((text) => <Example key={text} text={text} onInsert={onInsert} />)}
                        </div>
                    </div>
                ))}
            </section>
        ))}
    </div>
)

const UnsupportedTab = () => (
    <div>
        <div className="cg-unsupported-list">
            {UNSUPPORTED_ITEMS.map((item) => (
                <div key={item.label} className="cg-unsupported">
                    <CloseCircleFilled className="cg-no" />
                    <div>
                        <div className="cg-item-label">{item.label}</div>
                        <div className="cg-unsupported-example">“{item.example}”</div>
                        <div className="cg-item-detail">{item.reason}</div>
                    </div>
                </div>
            ))}
        </div>
        <div className="cg-always">
            <div className="cg-item-label">
                <SafetyCertificateFilled className="cg-always-icon" /> Luôn được đảm bảo, không cần ghi
            </div>
            <ul>
                {ALWAYS_APPLIED.map((text) => <li key={text}>{text}</li>)}
            </ul>
        </div>
    </div>
)

const TipsTab = ({ onInsert }) => (
    <div className="cg-tips">
        <section className="cg-group">
            <div className="cg-group-title">Mức độ quan trọng</div>
            {LEVEL_KEYWORDS.map(({ level, keywords, example }) => (
                <div key={level} className="cg-item">
                    <div className="cg-item-label">
                        <Tag color={LEVEL_META[level].color}>{LEVEL_META[level].label}</Tag>
                        <span className="cg-item-detail">{keywords}</span>
                    </div>
                    <div className="cg-examples"><Example text={example} onInsert={onInsert} /></div>
                </div>
            ))}
        </section>
        {WRITING_TIPS.map((tip) => (
            <section key={tip.title} className="cg-group">
                <div className="cg-group-title">{tip.title}</div>
                <div className="cg-item-detail">{tip.text}</div>
                <div className="cg-examples"><Example text={tip.example} onInsert={onInsert} /></div>
            </section>
        ))}
    </div>
)

/**
 * Hệ thống hiểu được những yêu cầu nào (và chưa hiểu được những gì).
 * onInsertExample(text): có thì câu ví dụ bấm được để thêm vào ô yêu cầu.
 */
const ConstraintGuide = ({ onInsertExample, maxHeight = 420 }) => (
    <div className="cg-card">
        <div className="cg-header">
            <QuestionCircleOutlined aria-hidden="true" /> Hệ thống hiểu được những yêu cầu nào?
        </div>
        <Tabs
            size="small"
            className="cg-tabs"
            items={[
                {
                    key: 'supported',
                    label: <span><CheckCircleFilled className="cg-ok" /> Hỗ trợ ({SUPPORTED_COUNT})</span>,
                    children: <div className="cg-scroll" style={{ maxHeight }}><SupportedTab onInsert={onInsertExample} /></div>
                },
                {
                    key: 'unsupported',
                    label: <span><CloseCircleFilled className="cg-no" /> Chưa hỗ trợ ({UNSUPPORTED_ITEMS.length})</span>,
                    children: <div className="cg-scroll" style={{ maxHeight }}><UnsupportedTab /></div>
                },
                {
                    key: 'tips',
                    label: 'Cách viết',
                    children: <div className="cg-scroll" style={{ maxHeight }}><TipsTab onInsert={onInsertExample} /></div>
                }
            ]}
        />
    </div>
)

export default ConstraintGuide

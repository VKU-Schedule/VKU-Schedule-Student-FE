import { parsePeriods } from './courseUtils'

// Tách danh sách tiết thành các khoảng liên tiếp, vd. [1,2,3,6,7] -> [{1,3}, {6,7}]
export const toRanges = (periodList) => {
    const sorted = [...new Set(periodList)].sort((a, b) => a - b)
    if (sorted.length === 0) return []

    const ranges = []
    let start = sorted[0]
    let end = sorted[0]
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i] === end + 1) {
            end = sorted[i]
        } else {
            ranges.push({ start, end })
            start = sorted[i]
            end = sorted[i]
        }
    }
    ranges.push({ start, end })
    return ranges
}

/**
 * Dựng lưới thời khoá biểu. Các buổi trùng tiết trong cùng ngày được gom thành một cụm
 * và chia làn (lane) để hiện song song, không buổi nào bị che.
 *
 * grid[day][period] là:
 *   - null: ô trống
 *   - 'occupied': thuộc rowSpan của một cụm phía trên
 *   - { start, end, span, lanes, items: [{ schedule, start, end, lane }] }: cụm bắt đầu ở tiết này
 */
export const buildCalendarGrid = (schedules, days, periods) => {
    const minPeriod = periods[0]
    const maxPeriod = periods[periods.length - 1]
    const grid = {}

    days.forEach(day => {
        grid[day] = {}
        periods.forEach(period => {
            grid[day][period] = null
        })

        const items = []
        schedules
            .filter(s => s.dayOfWeek === day)
            .forEach(schedule => {
                const inRange = parsePeriods(schedule.periods).filter(p => p >= minPeriod && p <= maxPeriod)
                toRanges(inRange).forEach(({ start, end }) => items.push({ schedule, start, end }))
            })

        items.sort((a, b) => a.start - b.start || b.end - a.end)

        // Gom các khoảng chồng nhau thành cụm
        const clusters = []
        items.forEach(item => {
            const last = clusters[clusters.length - 1]
            if (last && item.start <= last.end) {
                last.items.push(item)
                last.end = Math.max(last.end, item.end)
            } else {
                clusters.push({ start: item.start, end: item.end, items: [item] })
            }
        })

        clusters.forEach(cluster => {
            // Xếp làn tham lam: vào làn đầu tiên đã kết thúc trước tiết bắt đầu
            const laneEnds = []
            cluster.items.forEach(item => {
                let lane = laneEnds.findIndex(end => end < item.start)
                if (lane === -1) {
                    lane = laneEnds.length
                    laneEnds.push(item.end)
                } else {
                    laneEnds[lane] = item.end
                }
                item.lane = lane
            })

            grid[day][cluster.start] = {
                start: cluster.start,
                end: cluster.end,
                span: cluster.end - cluster.start + 1,
                lanes: laneEnds.length,
                items: cluster.items
            }
            for (let p = cluster.start + 1; p <= cluster.end; p++) {
                grid[day][p] = 'occupied'
            }
        })
    })

    return grid
}

// Số làn lớn nhất trong một ngày, để nới rộng cột ngày có lớp trùng giờ
export const maxLanesForDay = (grid, day) =>
    Object.values(grid[day]).reduce((max, cell) => (cell && cell !== 'occupied' ? Math.max(max, cell.lanes) : max), 1)

// Màu theo tên môn (15 màu)
export const getCourseColor = (courseName = '') => {
    let hash = 0
    for (let i = 0; i < courseName.length; i++) {
        hash = ((hash << 5) - hash) + courseName.charCodeAt(i)
        hash = hash & hash
    }
    return Math.abs(hash) % 15
}

// Mock API xếp lịch bất đồng bộ (VITE_USE_MOCK=true), cùng hợp đồng với Scheduling Service:
// POST /api/scheduling/jobs, GET /api/scheduling/jobs, GET /api/scheduling/jobs/{id}.
// Một "worker" chạy lần lượt từng job: queued -> running (các bước) -> succeeded / failed.
// Trạng thái tính từ mốc thời gian lúc đọc (không dùng timer) và lưu ở localStorage,
// nên tải lại trang vẫn thấy job tiếp tục chạy như với API thật.

const STORAGE_KEY = 'mockSchedulingJobs'
const STEP_MS = 1500
const SCHEDULE_STEPS = ['guardrail', 'parse', 'sa', 'review_stats', 'scheduler']
// Xếp lại có preferences đã lưu: bỏ qua Guardrail và model
const RESCHEDULE_SAVED_STEPS = ['sa', 'review_stats', 'scheduler']
// use_reviews: false -> không gọi SA / Review Service
const withoutReviewSteps = (steps) => steps.filter((step) => step !== 'sa' && step !== 'review_stats')
const REVIEWS_DISABLED_REASON = 'Không áp dụng: bạn đã tắt lọc theo đánh giá (Review Service)'
// Prompt chứa các từ này bị Guardrail chặn (để thử luồng lỗi)
const BLOCKED_WORDS = /(hack|chửi|bạo lực|đánh nhau|ma tuý|ma túy)/i

const DAY_NAMES = {
  'Thứ 2': 'Thứ Hai', 'Thứ 3': 'Thứ Ba', 'Thứ 4': 'Thứ Tư', 'Thứ 5': 'Thứ Năm',
  'Thứ 6': 'Thứ Sáu', 'Thứ 7': 'Thứ Bảy', 'CN': 'Chủ Nhật', 'Chủ nhật': 'Chủ Nhật'
}
const FALLBACK_SLOTS = [
  ['Thứ Hai', [1, 2, 3]], ['Thứ Ba', [7, 8, 9]], ['Thứ Tư', [4, 5]], ['Thứ Năm', [1, 2, 3]],
  ['Thứ Sáu', [7, 8]], ['Thứ Ba', [1, 2]], ['Thứ Năm', [8, 9, 10]]
]

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms))
const iso = (ms) => (ms == null ? null : new Date(ms).toISOString())
const newId = () => `job_${Date.now().toString(16)}${Math.random().toString(16).slice(2, 8)}`
const httpError = (status, data) => Object.assign(new Error(data?.message || `HTTP ${status}`), { response: { status, data } })

const parsePeriods = (value) => {
  if (Array.isArray(value)) return value.map(Number)
  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed.map(Number)
  } catch { /* dạng "1,2,3" */ }
  return String(value || '').split(/[,\s]+/).filter(Boolean).map(Number)
}

const courseKey = (name, subTopic) => (subTopic ? `${name} @ ${subTopic}` : name)

// Lớp dạng response v2 (snake_case) từ một dòng mockSchedules
const toV2Class = (row, course) => ({
  course_name: course.name,
  sub_topic: course.sub_topic || null,
  class_index: String(row.classNumber),
  teacher: row.instructor,
  day: DAY_NAMES[row.dayOfWeek] || row.dayOfWeek,
  periods: parsePeriods(row.periods),
  area: row.location,
  room: row.roomNumber,
  language: row.language,
  field: row.major,
  class_size: row.capacity
})

const syntheticClasses = (course, seed) => [0, 1].map((i) => {
  const [day, periods] = FALLBACK_SLOTS[(seed + i * 3) % FALLBACK_SLOTS.length]
  return {
    course_name: course.name,
    sub_topic: course.sub_topic || null,
    class_index: String(i + 1),
    teacher: i === 0 ? 'TS. Nguyễn Thị Lan' : 'ThS. Trần Minh Quân',
    day,
    periods,
    area: i === 0 ? 'K' : 'V',
    room: i === 0 ? 'A201' : 'B105',
    language: 'Tiếng Việt',
    field: 'CNTT',
    class_size: 60
  }
})

const overlaps = (a, b) => a.day === b.day && a.periods.some((p) => b.periods.includes(p))

// result.constraints của Scheduling Service chỉ có {id, kind, level, weight, source};
// source là ràng buộc JSON v2 do model sinh (cùng dạng parsed_prompt.constraints[]).
// weight = trọng số cơ sở của khoá (vocab.py) hoặc job.weights[khoá], ×2 khi level = high.
const MOCK_RULES = [
  [/sáng/, { prefer: { session: 'sáng' } }, 'session', 2],
  [/học buổi chiều|thích học chiều/, { prefer: { session: 'chiều' } }, 'session', 2],
  [/thứ bảy|thứ 7|cuối tuần/, { avoid: { day: 'cuối tuần' }, level: 'high' }, 'day', 3],
  [/ít ngày/, { limit: 'study_days', max: 3 }, 'study_days', 2],
  [/khoảng trống/, { limit: 'gap_periods', max: 0 }, 'gap_periods', 1],
  [/về trước 4 giờ|trước 16/, { prefer: { end_time: { max: '16:00' } } }, 'end_time', 3],
  [/tối đa 2 môn/, { limit: 'subjects_per_day', max: 2 }, 'subjects_per_day', 2],
  [/dễ hiểu|nhiệt tình|giảng viên (dạy )?hay/, { prefer: { review: { phrase: 'giảng viên dạy dễ hiểu', aspect: 'ky_nang_giang_day', sentiment: 'positive' } } }, 'review', 4]
]
const isReviewRule = (source) => Boolean(source.prefer?.review || source.avoid?.review)
const KINDS = ['prefer', 'avoid', 'limit', 'relation']

// Các vế model không biểu diễn được -> unsupported (server ghi lý do "LLM không ánh xạ được")
const UNSUPPORTED_WORDS = /cùng (lớp )?(với )?bạn|máy lạnh|wifi|tín chỉ|online|trực tuyến|lịch thi|buổi tối|trùng lịch/

const clauses = (prompt) => (prompt || '').split(/[,.;\n]+/).map((c) => c.trim()).filter(Boolean)

// -> {constraints, disabled}: disabled = ràng buộc review khi job tắt lọc theo đánh giá
const mockConstraints = (job) => {
  const supported = clauses(job.prompt).filter((c) => !UNSUPPORTED_WORDS.test(c.toLowerCase())).join(', ').toLowerCase()
  const matched = MOCK_RULES
    .filter(([pattern]) => pattern.test(supported))
    .map(([, source, key, base], id) => ({
      id,
      kind: KINDS.find((k) => k in source),
      level: source.level || 'normal',
      weight: (job.weights?.[key] ?? base) * (source.level === 'high' ? 2 : 1),
      source
    }))
  if (job.use_reviews !== false) return { constraints: matched, disabled: [] }
  return {
    constraints: matched.filter((c) => !isReviewRule(c.source)),
    disabled: matched.filter((c) => isReviewRule(c.source))
      .map((c) => ({ index: c.id, source: c.source, reason: REVIEWS_DISABLED_REASON }))
  }
}

const mockUnsupported = (prompt) => clauses(prompt)
  .filter((c) => UNSUPPORTED_WORDS.test(c.toLowerCase()))
  .map((source) => ({ index: null, source, reason: 'LLM không ánh xạ được' }))

const buildResult = (job, mockSchedules) => {
  const pinned = new Map((job.pinned || []).map((p) => [p.course, String(p.class_index)]))
  const candidates = job.courses.map((course, i) => {
    let rows = mockSchedules
      .filter((s) => s.courseName.toLowerCase() === course.name.toLowerCase())
      .map((row) => toV2Class(row, course))
    if (rows.length === 0) rows = syntheticClasses(course, i)
    const pin = pinned.get(courseKey(course.name, course.sub_topic))
    if (pin) {
      const kept = rows.filter((r) => r.class_index === pin)
      if (kept.length) rows = kept
    }
    return rows
  })

  // Mỗi phương án chọn một lớp cho từng môn, tránh trùng giờ nếu được
  const options = []
  const seen = new Set()
  for (let shift = 0; shift < 6 && options.length < 3; shift++) {
    const chosen = []
    candidates.forEach((rows, i) => {
      const ordered = rows.map((_, k) => rows[(k + shift + i) % rows.length])
      chosen.push(ordered.find((c) => !chosen.some((x) => overlaps(x, c))) || ordered[0])
    })
    const key = chosen.map((c) => `${c.course_name}#${c.class_index}`).join('|')
    if (seen.has(key)) continue
    seen.add(key)
    options.push(chosen)
  }

  const { constraints, disabled } = mockConstraints(job)
  const unsupported = [...disabled, ...mockUnsupported(job.prompt)]
  return {
    version: '2.0',
    schedules: options.map((classes, i) => ({
      rank: i + 1,
      penalty: [0, 4, 9][i] ?? i * 5,
      hard_violations: 0,
      // Phương án sau chưa đạt hết ràng buộc đầu tiên (để thấy "Chưa đạt")
      violations: i > 0 && constraints.length ? [{ constraint_id: 0, amount: i, penalty: [0, 4, 9][i] ?? i * 5, hard: false }] : [],
      classes
    })),
    constraints,
    unsupported,
    warnings: job.type === 'reschedule' ? [`Giữ nguyên ${pinned.size} lớp đã đăng ký thành công`] : [],
    infeasible: [],
    meta: { algorithm: 'cpsat', elapsed_ms: STEP_MS, courses: job.courses.length },
    prompt: job.prompt,
    parsed_prompt: {
      version: '2.0',
      constraints: [...constraints, ...disabled].map((c) => c.source),
      ...(unsupported.length > disabled.length ? { unsupported: mockUnsupported(job.prompt).map((u) => u.source) } : {})
    },
    pipeline: {
      guardrail: { checked: !job.preferences_given },
      ...(job.use_reviews === false ? { review: { enabled: false, skipped: disabled.length } } : {}),
      request_id: job.id
    }
  }
}

const blockedError = () => ({
  status: 422,
  code: 'prompt_blocked',
  message: 'Yêu cầu chứa nội dung không phù hợp',
  body: {
    error: 'prompt_blocked',
    message: 'Yêu cầu chứa nội dung không phù hợp',
    suggestion: 'Hãy mô tả mong muốn về lịch học, ví dụ: "tôi thích học buổi sáng"',
    issues: [{ type: 'toxicity', message: 'Nội dung có từ ngữ không phù hợp' }]
  }
})

const load = () => {
  try {
    const jobs = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (Array.isArray(jobs)) return jobs
  } catch { /* hỏng thì tạo lại */ }
  return null
}

const save = (jobs) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs))
  } catch { /* bỏ qua */ }
}

// Hai lần chạy mẫu: một lần bị Guardrail chặn, một lần thành công
const seed = () => {
  const now = Date.now()
  const day = 24 * 3600 * 1000
  return [
    {
      id: 'job_seed_blocked', type: 'schedule', prompt: 'hack hệ thống cho tôi lớp đẹp',
      courses: [{ name: 'Lập trình Java', sub_topic: 'Nâng cao' }, { name: 'Cơ sở dữ liệu' }],
      pinned: [], preferences_given: false,
      created_at: now - day - 4000, start_at: now - day - 3000, steps: ['guardrail'], fail: true
    },
    {
      id: 'job_seed_ok', type: 'schedule', prompt: 'tôi thích học buổi sáng, không học thứ bảy',
      courses: [{ name: 'Lập trình Java', sub_topic: 'Nâng cao' }, { name: 'Cơ sở dữ liệu' }, { name: 'Mạng máy tính', sub_topic: 'Cơ bản' }],
      pinned: [], preferences_given: false,
      created_at: now - 2 * day, start_at: now - 2 * day + 500, steps: SCHEDULE_STEPS, fail: false
    }
  ]
}

const finishAt = (job) => job.start_at + job.steps.length * STEP_MS

export const createMockSchedulingAPI = (mockSchedules) => {
  let jobs = load()
  if (!jobs) {
    jobs = seed()
    save(jobs)
  }

  const summary = (job, now = Date.now()) => {
    const end = finishAt(job)
    let status = 'succeeded'
    let step = null
    let position = null
    if (now < job.start_at) {
      status = 'queued'
      position = jobs.filter((j) => j.id !== job.id && j.start_at < job.start_at && finishAt(j) > now).length
    } else if (now < end) {
      status = 'running'
      step = job.steps[Math.min(job.steps.length - 1, Math.floor((now - job.start_at) / STEP_MS))]
    } else if (job.fail) {
      status = 'failed'
    }
    const final = status === 'succeeded' || status === 'failed'
    const error = status === 'failed' ? blockedError() : null
    return {
      id: job.id,
      type: job.type,
      status,
      step,
      position,
      courses: job.courses,
      prompt: job.prompt,
      created_at: iso(job.created_at),
      started_at: status === 'queued' ? null : iso(job.start_at),
      finished_at: final ? iso(end) : null,
      elapsed_ms: final ? end - job.start_at : null,
      schedule_count: status === 'succeeded' ? buildResult(job, mockSchedules).schedules.length : null,
      use_reviews: job.use_reviews !== false,
      weights: job.weights || null,
      error: error && { status: error.status, code: error.code, message: error.message }
    }
  }

  const detail = (job) => {
    const base = summary(job)
    return {
      ...base,
      pinned: job.pinned || [],
      preferences_given: Boolean(job.preferences_given),
      result: base.status === 'succeeded' ? buildResult(job, mockSchedules) : null,
      error: base.status === 'failed' ? blockedError() : null
    }
  }

  return {
    submitJob: async (body) => {
      await delay()
      if (!['schedule', 'reschedule'].includes(body?.type)) throw httpError(400, { error: 'type phải là "schedule" hoặc "reschedule"' })
      if (!Array.isArray(body.courses) || body.courses.length === 0) throw httpError(400, { error: 'courses không được rỗng' })
      if (!body.prompt?.trim() && !body.preferences) throw httpError(400, { error: 'prompt không được rỗng' })
      const now = Date.now()
      const preferencesGiven = body.type === 'reschedule' && Boolean(body.preferences)
      const fail = !preferencesGiven && BLOCKED_WORDS.test(body.prompt || '')
      const job = {
        id: newId(),
        type: body.type,
        prompt: body.prompt || '',
        courses: body.courses,
        pinned: body.pinned || [],
        preferences_given: preferencesGiven,
        use_reviews: body.use_reviews !== false,
        weights: body.weights || null,
        created_at: now,
        start_at: Math.max(now, ...jobs.map(finishAt)),
        steps: fail
          ? ['guardrail']
          : (body.use_reviews === false ? withoutReviewSteps : (steps) => steps)(preferencesGiven ? RESCHEDULE_SAVED_STEPS : SCHEDULE_STEPS),
        fail
      }
      jobs.push(job)
      save(jobs)
      const s = summary(job, now)
      return { status: 202, data: { id: s.id, type: s.type, status: s.status === 'running' ? 'queued' : s.status, position: s.position ?? 0, created_at: s.created_at } }
    },

    getJob: async (id) => {
      await delay(150)
      const job = jobs.find((j) => j.id === id)
      if (!job) throw httpError(404, { error: 'not_found', message: 'Không tìm thấy lần xếp lịch này' })
      return { data: detail(job) }
    },

    listJobs: async ({ page = 0, size = 20 } = {}) => {
      await delay()
      const sorted = [...jobs].sort((a, b) => b.created_at - a.created_at)
      const items = sorted.slice(page * size, page * size + size).map((j) => summary(j))
      return { data: { items, total: sorted.length, page, size } }
    }
  }
}

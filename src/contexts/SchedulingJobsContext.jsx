import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, notification } from 'antd'
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { schedulingAPI } from '../services/api'
import { useAuth } from './AuthContext'
import { isFinalStatus, jobErrorAsAxios } from '../utils/schedulingJobs'
import { schedulingErrorMessage } from '../utils/scheduleMapper'

// Xếp lịch chạy bất đồng bộ: gửi job (POST /api/scheduling/jobs) rồi hỏi trạng thái mỗi 2 s.
// Job đang chạy được nhớ trong localStorage (theo sinh viên), nên rời trang / tải lại vẫn theo dõi tiếp;
// job xong mà không còn trang nào chờ kết quả thì hiện thông báo dẫn tới Lịch sử xếp lịch.

const POLL_MS = 2000
const STORAGE_PREFIX = 'schedulingActiveJobs'

const SchedulingJobsContext = createContext(null)

export const useSchedulingJobs = () => {
    const context = useContext(SchedulingJobsContext)
    if (!context) throw new Error('useSchedulingJobs must be used within SchedulingJobsProvider')
    return context
}

/** Lỗi khi trang ngừng chờ (đóng modal / rời trang): job vẫn chạy, kết quả sẽ báo bằng thông báo */
export const isDetachedError = (error) => Boolean(error?.detached)

const readIds = (key) => {
    try {
        const ids = JSON.parse(localStorage.getItem(key) || '[]')
        return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
    } catch {
        return []
    }
}

const writeIds = (key, ids) => {
    try {
        if (ids.length) localStorage.setItem(key, JSON.stringify(ids))
        else localStorage.removeItem(key)
    } catch { /* localStorage đầy / bị chặn: chỉ mất khả năng theo dõi sau khi tải lại */ }
}

export const SchedulingJobsProvider = ({ children }) => {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [notify, notificationHolder] = notification.useNotification()
    const storageKey = `${STORAGE_PREFIX}:${user?.id ?? 'anonymous'}`

    // Job do trình duyệt này gửi và chưa thấy kết thúc (lưu localStorage)
    const activeRef = useRef(new Set(readIds(storageKey)))
    const [activeCount, setActiveCount] = useState(activeRef.current.size)
    // id -> Set<{update(job), error(err)}>: trang đang chờ / đang xem job
    const listenersRef = useRef(new Map())
    const pollingRef = useRef(false)

    useEffect(() => {
        activeRef.current = new Set(readIds(storageKey))
        setActiveCount(activeRef.current.size)
    }, [storageKey])

    const persist = useCallback(() => {
        writeIds(storageKey, [...activeRef.current])
        setActiveCount(activeRef.current.size)
    }, [storageKey])

    const addActive = useCallback((id) => {
        activeRef.current.add(id)
        persist()
    }, [persist])

    const removeActive = useCallback((id) => {
        if (activeRef.current.delete(id)) persist()
    }, [persist])

    const subscribe = useCallback((id, listener) => {
        const map = listenersRef.current
        if (!map.has(id)) map.set(id, new Set())
        map.get(id).add(listener)
        return () => {
            const set = map.get(id)
            if (!set) return
            set.delete(listener)
            if (set.size === 0) map.delete(id)
        }
    }, [])

    const openJob = useCallback((id, key) => {
        notify.destroy(key)
        navigate(`/scheduling-history/${id}`)
    }, [notify, navigate])

    // Job kết thúc khi không còn trang nào chờ: một dòng thông báo gọn, nền trắng (màu success của theme VKU là vàng)
    const announce = useCallback((job) => {
        const key = `scheduling-job-${job.id}`
        const what = job.type === 'reschedule' ? 'Xếp lại lịch' : 'Xếp lịch'
        const link = (label) => (
            <Button type="link" size="small" style={{ padding: 0 }} onClick={() => openJob(job.id, key)}>{label}</Button>
        )
        if (job.status === 'succeeded') {
            const count = job.result?.schedules?.length ?? job.schedule_count ?? 0
            notify.open({
                key,
                icon: <CheckCircleFilled style={{ color: '#52c41a' }} />,
                message: `${what} xong`,
                description: count > 0 ? `Tìm thấy ${count} phương án.` : 'Không tìm thấy phương án nào.',
                actions: link('Xem kết quả'),
                duration: 8,
                showProgress: true,
                pauseOnHover: true
            })
        } else {
            notify.open({
                key,
                icon: <CloseCircleFilled style={{ color: 'var(--vku-red)' }} />,
                message: `${what} thất bại`,
                description: schedulingErrorMessage(jobErrorAsAxios(job)),
                actions: link('Xem chi tiết'),
                duration: 0
            })
        }
    }, [notify, openJob])

    const pollOnce = useCallback(async () => {
        if (pollingRef.current) return
        const ids = [...new Set([...activeRef.current, ...listenersRef.current.keys()])]
        if (ids.length === 0) return
        pollingRef.current = true
        try {
            await Promise.all(ids.map(async (id) => {
                let job
                try {
                    job = (await schedulingAPI.getJob(id)).data
                } catch (error) {
                    // 404: job không còn / không phải của mình -> thôi theo dõi; lỗi khác: thử lại lần sau
                    if (error?.response?.status === 404) {
                        removeActive(id)
                        listenersRef.current.get(id)?.forEach((l) => l.error?.(error))
                    }
                    return
                }
                const listeners = [...(listenersRef.current.get(id) || [])]
                listeners.forEach((l) => l.update(job))
                if (isFinalStatus(job.status) && activeRef.current.has(id)) {
                    removeActive(id)
                    if (listeners.length === 0) announce(job)
                }
            }))
        } finally {
            pollingRef.current = false
        }
    }, [announce, removeActive])

    useEffect(() => {
        pollOnce() // tiếp tục theo dõi ngay sau khi tải lại trang
        const timer = setInterval(pollOnce, POLL_MS)
        return () => clearInterval(timer)
    }, [pollOnce])

    /**
     * Gửi job và chờ kết quả.
     * - onProgress(job): mỗi lần trạng thái được cập nhật (status, step, position)
     * - signal: AbortSignal; khi abort trang ngừng chờ (promise reject với isDetachedError), job vẫn chạy
     * Resolve với job.result (response xếp lịch v2); reject với lỗi dạng axios {response: {status, data}}.
     */
    const runJob = useCallback(async (body, { onProgress, signal } = {}) => {
        const { data: created } = await schedulingAPI.submitJob(body)
        const id = created.id
        addActive(id)
        const detached = () => Object.assign(new Error('detached'), { detached: true, jobId: id })
        if (signal?.aborted) throw detached()
        onProgress?.({ ...created, step: null })

        return new Promise((resolve, reject) => {
            let unsubscribe = () => {}
            const onAbort = () => {
                unsubscribe()
                reject(detached())
            }
            unsubscribe = subscribe(id, {
                update: (job) => {
                    if (!isFinalStatus(job.status)) {
                        onProgress?.(job)
                        return
                    }
                    unsubscribe()
                    signal?.removeEventListener('abort', onAbort)
                    if (job.status === 'succeeded') resolve({ ...job.result, jobId: id })
                    else reject(jobErrorAsAxios(job))
                },
                error: (error) => {
                    unsubscribe()
                    signal?.removeEventListener('abort', onAbort)
                    reject(error)
                }
            })
            signal?.addEventListener('abort', onAbort, { once: true })
        })
    }, [addActive, subscribe])

    /** Theo dõi một job (trang chi tiết): onUpdate(job) mỗi lần hỏi; trả về hàm huỷ theo dõi */
    const watchJob = useCallback((id, onUpdate, onError) => subscribe(id, { update: onUpdate, error: onError }), [subscribe])

    const value = useMemo(() => ({ runJob, watchJob, activeCount }), [runJob, watchJob, activeCount])

    return (
        <SchedulingJobsContext.Provider value={value}>
            {notificationHolder}
            {children}
        </SchedulingJobsContext.Provider>
    )
}

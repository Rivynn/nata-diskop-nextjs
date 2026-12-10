'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type {
  AttendanceStatus,
  ParticipantTrainingSummary,
  TrainingStatus
} from '@/types/apps/attendanceTypes'

export type AttendanceStatsSummary = {
  totalSessions: number
  presentCount: number
  permissionOrSickCount: number
  absentCount: number
}

type UseAttendanceOptions = {
  skipInitialFetch?: boolean
}

type RefreshOptions = {
  silent?: boolean
}

function extractSummaries(payload: unknown): ParticipantTrainingSummary[] {
  if (Array.isArray(payload)) {
    return payload as ParticipantTrainingSummary[]
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as {
      data?: unknown
      summaries?: unknown
      attendances?: unknown
    }
    if (Array.isArray(obj.data)) {
      return obj.data as ParticipantTrainingSummary[]
    }
    if (Array.isArray(obj.summaries)) {
      return obj.summaries as ParticipantTrainingSummary[]
    }
    if (Array.isArray(obj.attendances)) {
      return obj.attendances as ParticipantTrainingSummary[]
    }
  }
  return []
}

async function extractErrorMessage(
  res: Response,
  fallback: string
): Promise<string> {
  const json = (await res.json().catch(() => null)) as {
    message?: string
    error?: string
  } | null

  return json?.message || json?.error || `${fallback} (HTTP ${res.status})`
}

export const useAttendance = (options: UseAttendanceOptions = {}) => {
  const { skipInitialFetch = false } = options

  const [summaries, setSummaries] = useState<ParticipantTrainingSummary[]>([])
  const [loading, setLoading] = useState(!skipInitialFetch)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [trainingFilter, setTrainingFilter] = useState('all')
  const [trainingStatusFilter, setTrainingStatusFilter] = useState<
    TrainingStatus | 'all'
  >('all')

  const refresh = useCallback(async (refreshOptions: RefreshOptions = {}) => {
    const { silent = false } = refreshOptions

    if (!silent) {
      setLoading(true)
    }
    setError(null)

    try {
      const res = await fetch('/api/attendance', {
        cache: 'no-store',
        credentials: 'include'
      })

      if (!res.ok) {
        const msg = await extractErrorMessage(
          res,
          'Gagal memuat data kehadiran dari database'
        )
        throw new Error(msg)
      }

      const json = await res.json().catch(() => null)
      setSummaries(extractSummaries(json))
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memuat data kehadiran'
      setError(msg)
      if (!silent) {
        setSummaries([])
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!skipInitialFetch) {
      void refresh()
    }
  }, [skipInitialFetch, refresh])

  const trainingOptions = useMemo(() => {
    const map = new Map<string, string>()

    summaries.forEach(item => {
      if (item.training?.trainingId && item.training?.trainingName) {
        map.set(item.training.trainingId, item.training.trainingName)
      }
    })

    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [summaries])

  const stats = useMemo<AttendanceStatsSummary>(() => {
    let totalSessions = 0
    let presentCount = 0
    let permissionOrSickCount = 0
    let absentCount = 0

    summaries.forEach(item => {
      totalSessions += item.sessions?.length ?? 0
      presentCount += item.attendanceStats?.present ?? 0
      permissionOrSickCount +=
        (item.attendanceStats?.permission ?? 0) +
        (item.attendanceStats?.sick ?? 0)
      absentCount += item.attendanceStats?.absent ?? 0
    })

    return {
      totalSessions,
      presentCount,
      permissionOrSickCount,
      absentCount
    }
  }, [summaries])

  const resetFilters = useCallback(() => {
    setTrainingFilter('all')
    setTrainingStatusFilter('all')
  }, [])

  const updateSessionAttendance = useCallback(
    async (
      summaryRecord: ParticipantTrainingSummary,
      sessionId: number,
      newStatus: AttendanceStatus,
      notes: string
    ): Promise<ParticipantTrainingSummary> => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(
          `/api/attendance/${encodeURIComponent(String(summaryRecord.id))}/sessions/${encodeURIComponent(String(sessionId))}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              status: newStatus,
              adminNotes: notes
            })
          }
        )

        if (!res.ok) {
          const msg = await extractErrorMessage(
            res,
            'Gagal memperbarui data kehadiran'
          )
          throw new Error(msg)
        }

        const json = (await res.json().catch(() => null)) as {
          data?: ParticipantTrainingSummary
          summary?: ParticipantTrainingSummary
        } | null

        const updatedFromApi =
          json?.data ??
          json?.summary ??
          (json && 'id' in json ? (json as ParticipantTrainingSummary) : null)

        await refresh({ silent: true })

        if (updatedFromApi) {
          return updatedFromApi
        }

        return summaryRecord
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui data kehadiran'
        setError(msg)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [refresh]
  )

  return {
    summaries,
    loading,
    submitting,
    error,
    stats,
    trainingFilter,
    setTrainingFilter,
    trainingStatusFilter,
    setTrainingStatusFilter,
    trainingOptions,
    resetFilters,
    refresh,
    fetchAttendance: refresh,
    updateSessionAttendance
  }
}

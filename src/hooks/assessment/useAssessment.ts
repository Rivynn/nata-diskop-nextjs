'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type {
  AssessmentStatus,
  ParticipantAssessment
} from '@/types/apps/assessmentTypes'

export type AssessmentStats = {
  totalTrainings: number
  totalParticipants: number
  pendingCount: number
  assessedCount: number
}

const EMPTY_STATS: AssessmentStats = {
  totalTrainings: 0,
  totalParticipants: 0,
  pendingCount: 0,
  assessedCount: 0
}

function calculateStats(items: ParticipantAssessment[]): AssessmentStats {
  const uniqueTrainings = new Set(items.map(item => item.training.trainingId))
  const pendingCount = items.filter(item => item.status === 'pending').length
  const assessedCount = items.filter(item => item.status !== 'pending').length

  return {
    totalTrainings: uniqueTrainings.size,
    totalParticipants: items.length,
    pendingCount,
    assessedCount
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text()
  const json = text ? JSON.parse(text) : null

  if (!res.ok) {
    throw new Error(json?.message || json?.error || `Request gagal (${res.status})`)
  }

  return (json?.data ?? json) as T
}

export function useAssessment() {
  const [assessments, setAssessments] = useState<ParticipantAssessment[]>([])
  const [stats, setStats] = useState<AssessmentStats>(EMPTY_STATS)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [trainingFilter, setTrainingFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<AssessmentStatus | 'all'>(
    'all'
  )

  const fetchAssessments = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/assessments', { cache: 'no-store' })
      const payload = await parseResponse<
        | ParticipantAssessment[]
        | { items?: ParticipantAssessment[]; stats?: AssessmentStats }
      >(res)

      const items = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : []

      setAssessments(items)
      setStats(
        !Array.isArray(payload) && payload?.stats
          ? payload.stats
          : calculateStats(items)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data penilaian dari database.'
      )
      setAssessments([])
      setStats(EMPTY_STATS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchAssessments()
  }, [fetchAssessments])

  const trainingOptions = useMemo(() => {
    const map = new Map<string, string>()
    assessments.forEach(item => {
      map.set(item.training.trainingId, item.training.trainingName)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [assessments])

  const filteredAssessments = useMemo(() => {
    return assessments.filter(item => {
      const matchTraining =
        trainingFilter === 'all' || item.training.trainingId === trainingFilter
      const matchStatus =
        statusFilter === 'all' || item.status === statusFilter
      return matchTraining && matchStatus
    })
  }, [assessments, trainingFilter, statusFilter])

  const resetFilters = useCallback(() => {
    setTrainingFilter('all')
    setStatusFilter('all')
  }, [])

  const updateComponentScore = useCallback(
    async (
      record: ParticipantAssessment,
      componentId: number | string,
      score: number
    ): Promise<ParticipantAssessment> => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(`/api/assessments/${record.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ componentId, score })
        })
        const updated = await parseResponse<ParticipantAssessment>(res)

        setAssessments(prev => {
          const next = prev.map(item =>
            item.id === record.id ? updated : item
          )
          setStats(calculateStats(next))
          return next
        })

        return updated
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui nilai komponen.'
        setError(msg)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  const updateAdminNote = useCallback(
    async (
      record: ParticipantAssessment,
      adminNotes: string
    ): Promise<ParticipantAssessment> => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(`/api/assessments/${record.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminNotes })
        })
        const updated = await parseResponse<ParticipantAssessment>(res)

        setAssessments(prev =>
          prev.map(item => (item.id === record.id ? updated : item))
        )

        return updated
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan catatan administrator.'
        setError(msg)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  return {
    assessments,
    filteredAssessments,
    stats,
    loading,
    submitting,
    error,
    setError,
    trainingFilter,
    setTrainingFilter,
    statusFilter,
    setStatusFilter,
    trainingOptions,
    resetFilters,
    refetch: fetchAssessments,
    updateComponentScore,
    updateAdminNote
  }
}

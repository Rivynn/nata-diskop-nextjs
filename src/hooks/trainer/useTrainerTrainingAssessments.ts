'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TrainerTrainingAssessmentPayload } from '@/services/trainer/training-assessments.service'

const EMPTY_STATS: TrainerTrainingAssessmentPayload['stats'] = {
  totalParticipants: 0,
  pendingCount: 0,
  assessedCount: 0,
  passedCount: 0,
  averageScore: 0
}

export function useTrainerTrainingAssessments(trainingId: string) {
  const [data, setData] = useState<TrainerTrainingAssessmentPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAssessments = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!trainingId) return
      const isSilent = Boolean(options?.silent)

      try {
        if (!isSilent) setLoading(true)
        setError(null)

        const res = await fetch(`/api/trainer/trainings/${trainingId}/assessments`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store'
        })

        const json = await res.json()
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal memuat data penilaian.')
        }

        setData(json.data as TrainerTrainingAssessmentPayload)
      } catch (err) {
        if (!isSilent) {
          setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat nilai.')
        }
      } finally {
        if (!isSilent) setLoading(false)
      }
    },
    [trainingId]
  )

  useEffect(() => {
    fetchAssessments()
  }, [fetchAssessments])

  const saveAssessment = useCallback(
    async (
      participantId: string,
      payload: {
        taskScore: number
        examScore: number
        practiceScore: number
        feedback?: string | null
        useAutoTaskScore?: boolean
        finalScoreSource?: 'AUTO' | 'MANUAL'
        manualFinalScore?: number | null
        manualOverrideReason?: string | null
      }
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        setSubmitting(true)
        const res = await fetch(
          `/api/trainer/trainings/${trainingId}/assessments/${participantId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }
        )
        const json = await res.json()
        if (!res.ok || !json?.success) {
          return { ok: false, message: json?.message || 'Gagal menyimpan nilai.' }
        }
        await fetchAssessments({ silent: true })
        return { ok: true, message: json?.message || 'Nilai berhasil disimpan.' }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menyimpan nilai.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [trainingId, fetchAssessments]
  )

  const assessments = useMemo(() => data?.assessments ?? [], [data?.assessments])

  return {
    training: data?.training ?? null,
    stats: data?.stats ?? EMPTY_STATS,
    assessments,
    loading,
    submitting,
    error,
    setError,
    refetch: () => fetchAssessments({ silent: false }),
    saveAssessment
  }
}

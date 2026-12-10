'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantAssessmentsPageDTO } from '@/services/participant/participantAssessments.service'

export function useParticipantAssessments(
  trainingId: string,
  initialData: ParticipantAssessmentsPageDTO | null = null
) {
  const [data, setData] = useState<ParticipantAssessmentsPageDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [error, setError] = useState<string | null>(null)

  const fetchAssessments = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/assessments`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data nilai dan kelulusan.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data nilai dan kelulusan.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchAssessments()
    }
  }, [fetchAssessments, initialData, trainingId])

  return {
    data,
    loading,
    error,
    refetch: fetchAssessments
  }
}

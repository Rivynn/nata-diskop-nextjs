'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TrainerTrainingEvaluationsPayload } from '@/services/trainer/training-evaluations.service'

const EMPTY_STATS: TrainerTrainingEvaluationsPayload['stats'] = {
  totalParticipants: 0,
  totalRespondents: 0,
  responseRate: 0,
  averageOverallRating: 0,
  averageMaterialRating: 0,
  averageInstructorRating: 0
}

export function useTrainerTrainingEvaluations(trainingId: string) {
  const [data, setData] = useState<TrainerTrainingEvaluationsPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEvaluations = useCallback(async () => {
    if (!trainingId) return
    try {
      setLoading(true)
      setError(null)

      const res = await fetch(`/api/trainer/trainings/${trainingId}/evaluations`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat hasil evaluasi pelatihan.')
      }

      setData(json.data as TrainerTrainingEvaluationsPayload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat evaluasi.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    fetchEvaluations()
  }, [fetchEvaluations])

  const evaluations = useMemo(() => data?.evaluations ?? [], [data?.evaluations])

  return {
    training: data?.training ?? null,
    stats: data?.stats ?? EMPTY_STATS,
    evaluations,
    loading,
    error,
    setError,
    refetch: fetchEvaluations
  }
}

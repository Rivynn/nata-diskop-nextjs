'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  TrainerEvaluationRow,
  TrainerEvaluationSummary
} from '@/services/trainer/trainer-evaluation.service'

const defaultSummary: TrainerEvaluationSummary = {
  averageRating: 0,
  totalRatings: 0,
  visibleCount: 0,
  hiddenCount: 0,
  recentWeekCount: 0,
  positivePercentage: 0,
  weeklySeries: [0, 0, 0, 0, 0, 0, 0],
  breakdown: [5, 4, 3, 2, 1].map(rating => ({ rating, count: 0, percentage: 0 }))
}

export const useTrainerEvaluations = (trainingId?: string) => {
  const [evaluations, setEvaluations] = useState<TrainerEvaluationRow[]>([])
  const [summary, setSummary] = useState<TrainerEvaluationSummary>(defaultSummary)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEvaluations = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const endpoint = trainingId
        ? `/api/trainer/trainings/${encodeURIComponent(trainingId)}/evaluations`
        : '/api/trainer/evaluations'

      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data evaluasi instruktur.')
      }

      setEvaluations(json.data?.evaluations ?? [])
      if (json.data?.summary) {
        setSummary(json.data.summary)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat evaluasi.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    fetchEvaluations()
  }, [fetchEvaluations])

  return {
    evaluations,
    summary,
    loading,
    error,
    setError,
    refetch: fetchEvaluations
  }
}

export type { TrainerEvaluationRow, TrainerEvaluationSummary }

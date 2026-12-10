'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  EvaluationItemDTO,
  EvaluationSource,
  EvaluationVisibility,
  InstructorEvaluationProfileDTO,
  SourceSummaryDTO,
  WeeklyStatisticsDTO
} from '@/services/instructorEvaluation.service'

export type {
  EvaluationItemDTO,
  EvaluationSource,
  EvaluationVisibility,
  InstructorEvaluationProfileDTO,
  SourceSummaryDTO,
  WeeklyStatisticsDTO
}

const DEFAULT_SUMMARY = (source: EvaluationSource): SourceSummaryDTO => ({
  source,
  totalReviews: 0,
  weightedRating: 0,
  positivePercentage: 0,
  weeklyGrowth: 0,
  breakdown: [
    { rating: 5, value: 0 },
    { rating: 4, value: 0 },
    { rating: 3, value: 0 },
    { rating: 2, value: 0 },
    { rating: 1, value: 0 }
  ]
})

const DEFAULT_STATISTICS: WeeklyStatisticsDTO = {
  series: [0, 0, 0, 0, 0, 0, 0],
  newReviews: 0,
  change: 0,
  positivePercentage: 0
}

export function useInstructorEvaluations(
  instructorId: string,
  source: EvaluationSource
) {
  const [instructor, setInstructor] =
    useState<InstructorEvaluationProfileDTO | null>(null)
  const [summary, setSummary] = useState<SourceSummaryDTO>(() =>
    DEFAULT_SUMMARY(source)
  )
  const [statistics, setStatistics] = useState<WeeklyStatisticsDTO>(
    DEFAULT_STATISTICS
  )
  const [reviews, setReviews] = useState<EvaluationItemDTO[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEvaluations = useCallback(async () => {
    if (!instructorId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const query = new URLSearchParams({ source })
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(instructorId)}/evaluations?${query.toString()}`,
        {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || `HTTP ${res.status}`)
      }

      setInstructor(json.instructor ?? null)
      setSummary(json.summary ?? DEFAULT_SUMMARY(source))
      setStatistics(json.statistics ?? DEFAULT_STATISTICS)
      setReviews(Array.isArray(json.reviews) ? json.reviews : [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data evaluasi pelatih.'
      )
      setSummary(DEFAULT_SUMMARY(source))
      setStatistics(DEFAULT_STATISTICS)
      setReviews([])
    } finally {
      setLoading(false)
    }
  }, [instructorId, source])

  useEffect(() => {
    void fetchEvaluations()
  }, [fetchEvaluations])

  const toggleVisibility = useCallback(
    async (evaluationId: number | string) => {
      const target = reviews.find(item => item.id === evaluationId)
      if (!target) return

      const previousVisibility = target.visibility
      const nextVisibility: EvaluationVisibility =
        previousVisibility === 'visible' ? 'hidden' : 'visible'

      setReviews(prev =>
        prev.map(item =>
          item.id === evaluationId
            ? { ...item, visibility: nextVisibility }
            : item
        )
      )

      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(instructorId)}/evaluations`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              evaluationId,
              visibility: nextVisibility
            })
          }
        )

        if (!res.ok) {
          setReviews(prev =>
            prev.map(item =>
              item.id === evaluationId
                ? { ...item, visibility: previousVisibility }
                : item
            )
          )
        }
      } catch {
        setReviews(prev =>
          prev.map(item =>
            item.id === evaluationId
              ? { ...item, visibility: previousVisibility }
              : item
          )
        )
      }
    },
    [instructorId, reviews]
  )

  return {
    instructor,
    summary,
    statistics,
    reviews,
    loading,
    error,
    refresh: fetchEvaluations,
    toggleVisibility
  }
}

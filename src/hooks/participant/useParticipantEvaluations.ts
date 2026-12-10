'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantEvaluationsPageDTO } from '@/services/participant/participantEvaluations.service'

export type SubmitEvaluationInput = {
  trainerProfileId: string
  rating: number
  title?: string
  comment?: string
}

export function useParticipantEvaluations(
  trainingId: string,
  initialData: ParticipantEvaluationsPageDTO | null = null
) {
  const [data, setData] = useState<ParticipantEvaluationsPageDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [submittingTrainerId, setSubmittingTrainerId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const fetchEvaluations = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/evaluations`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data evaluasi.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data evaluasi.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchEvaluations()
    }
  }, [fetchEvaluations, initialData, trainingId])

  const submitEvaluation = useCallback(
    async (input: SubmitEvaluationInput) => {
      if (!trainingId) return false

      setSubmittingTrainerId(input.trainerProfileId)
      setFeedback(null)

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/evaluations`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(input)
          }
        )

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal menyimpan evaluasi.')
        }

        setFeedback({
          type: 'success',
          text: json.message || 'Evaluasi instruktur berhasil disimpan.'
        })
        await fetchEvaluations()

        return true
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Gagal menyimpan evaluasi.'
        })

        return false
      } finally {
        setSubmittingTrainerId(null)
      }
    },
    [fetchEvaluations, trainingId]
  )

  return {
    data,
    loading,
    submittingTrainerId,
    error,
    feedback,
    clearFeedback: () => setFeedback(null),
    submitEvaluation,
    refetch: fetchEvaluations
  }
}

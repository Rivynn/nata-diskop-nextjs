'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ParticipantPostTrainingPageDTO,
  SubmitPostTrainingInput
} from '@/services/participant/participantPostTraining.service'

export function useParticipantPostTraining(
  trainingId: string,
  initialData: ParticipantPostTrainingPageDTO | null = null
) {
  const [data, setData] = useState<ParticipantPostTrainingPageDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const fetchPostTraining = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/post-training`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data pascapelatihan.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pascapelatihan.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchPostTraining()
    }
  }, [fetchPostTraining, initialData, trainingId])

  const submitResponse = useCallback(
    async (payload: SubmitPostTrainingInput) => {
      if (!trainingId) return false

      setSubmitting(true)
      setFeedback(null)

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/post-training`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload)
          }
        )

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal menyimpan data pascapelatihan.')
        }

        setFeedback({
          type: 'success',
          text: json.message || 'Data pascapelatihan berhasil disimpan.'
        })
        await fetchPostTraining()

        return true
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Gagal menyimpan data pascapelatihan.'
        })

        return false
      } finally {
        setSubmitting(false)
      }
    },
    [fetchPostTraining, trainingId]
  )

  return {
    data,
    loading,
    submitting,
    error,
    feedback,
    submitResponse,
    refetch: fetchPostTraining
  }
}

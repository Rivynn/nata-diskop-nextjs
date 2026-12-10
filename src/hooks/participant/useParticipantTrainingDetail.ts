'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantTrainingDetailDTO } from '@/services/participant/participantTrainingDetail.service'

export function useParticipantTrainingDetail(
  trainingId: string,
  initialData: ParticipantTrainingDetailDTO | null = null
) {
  const [training, setTraining] = useState<ParticipantTrainingDetailDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [error, setError] = useState<string | null>(null)

  const fetchDetail = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/participant/trainings/${encodeURIComponent(trainingId)}`, {
        cache: 'no-store',
        credentials: 'include'
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat informasi pelatihan.')
      }

      setTraining(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat informasi pelatihan.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchDetail()
    }
  }, [fetchDetail, initialData, trainingId])

  return {
    training,
    loading,
    error,
    refetch: fetchDetail
  }
}

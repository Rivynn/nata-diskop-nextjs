'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantTrainingCertificateDTO } from '@/services/participant/participantCertificate.service'

export function useParticipantCertificate(
  trainingId: string,
  initialData: ParticipantTrainingCertificateDTO | null = null
) {
  const [data, setData] = useState<ParticipantTrainingCertificateDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [error, setError] = useState<string | null>(null)

  const fetchCertificate = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/certificate`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data sertifikat.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data sertifikat.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchCertificate()
    }
  }, [fetchCertificate, initialData, trainingId])

  return {
    data,
    loading,
    error,
    refetch: fetchCertificate
  }
}
